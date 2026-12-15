/**
 * Raw Open Food Facts data -> internal model (owner: Felix). Mapping table: architecture section 6.
 * The ONLY place where environmental_score_* / ecoscore_* fallbacks live.
 * Rules: unknown fields ignored, wrong types become null or [], never throw, never pass raw objects on.
 *
 * Live finding (docs/specs/off-live-checks-2026-12-15.md, L5): a v3.6 read with cc=be returns the BELGIAN
 * score in environmental_score_score. The world grade and score are therefore read from
 * environmental_score_data.grades.world / scores.world first, then the top level fields.
 */
import type {
  Co2Stages,
  GreenAdjustments,
  GreenBaseline,
  GreenScore,
  PackagingPart,
  Product,
  ProductSummary,
} from "../../shared/model";
import { displayGreen, normaliseGreenGrade, normaliseNutriGrade, normaliseScore } from "../../shared/domain/grade";
import { offProductPage } from "./endpoints";
import type { Json, RawSearchBody, RawTaxonomyBody } from "./types";

/* ---------------- tolerant readers ---------------- */

export function asRecord(v: unknown): Json | null {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Json) : null;
}

export function asText(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

export function asNumber(v: unknown): number | null {
  return normaliseScore(v);
}

export function asTags(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((t): t is string => typeof t === "string" && t.trim() !== "") : [];
}

/** First defined (not null/undefined) value. */
function pick(...values: unknown[]): unknown {
  return values.find((v) => v !== undefined && v !== null);
}

/** product_quantity: number (seen live) or numeric string (fixtures); finite and above 0. */
export function quantityGrams(v: unknown): number | null {
  const n = asNumber(v);
  return n !== null && n > 0 ? n : null;
}

/** First comma separated brand, trimmed. */
export function firstBrand(v: unknown): string | null {
  const t = asText(v);
  return t === null ? null : asText(t.split(",")[0]);
}

/**
 * Image hosts allowed in the CSP img-src (netlify.toml). Keep both lists in sync (security review 2026-12-15).
 */
export const IMAGE_HOSTS: readonly string[] = ["images.openfoodfacts.org", "static.openfoodfacts.org"];

/** Only https images from an allow listed Open Food Facts host (no javascript: or third party URLs reach the UI). */
export function safeImage(v: unknown): string | null {
  const t = asText(v);
  if (t === null) return null;
  try {
    const u = new URL(t);
    return u.protocol === "https:" && u.port === "" && u.username === "" && u.password === "" && IMAGE_HOSTS.includes(u.hostname)
      ? u.toString()
      : null;
  } catch {
    return null;
  }
}

function safeCode(v: unknown, fallback: string): string {
  return typeof v === "string" && /^\d{1,20}$/.test(v) ? v : fallback;
}

/** Tag id from a plain string or a v3.6 { id } object. */
function tagId(v: unknown): string | null {
  return asText(v) ?? asText(asRecord(v)?.id);
}

/* ---------------- product ---------------- */

const CO2_STAGES: Record<keyof Co2Stages, string> = {
  agriculture: "co2_agriculture",
  processing: "co2_processing",
  packaging: "co2_packaging",
  transportation: "co2_transportation",
  distribution: "co2_distribution",
  consumption: "co2_consumption",
};

function mapBaseline(agribalyse: Json | null): GreenBaseline | null {
  if (!agribalyse) return null;
  const co2Stages = Object.fromEntries(
    Object.entries(CO2_STAGES).map(([k, field]) => [k, asNumber(agribalyse[field])]),
  ) as unknown as Co2Stages;
  return {
    score: asNumber(agribalyse.score),
    category: asText(agribalyse.name_en),
    co2PerKg: asNumber(agribalyse.co2_total),
    co2Stages,
  };
}

function mapPackaging(adjPackaging: Json | null, productPackagings: unknown): PackagingPart[] {
  // The adjustments block holds the parts that were scored (green-score-rules 2.5); fall back to packagings.
  const scored = Array.isArray(adjPackaging?.packagings) ? (adjPackaging.packagings as unknown[]) : [];
  const source = scored.length > 0 ? scored : Array.isArray(productPackagings) ? productPackagings : [];
  return source
    .map((p) => asRecord(p))
    .filter((p): p is Json => p !== null)
    .map((p) => ({ material: tagId(p.material), shape: tagId(p.shape) }))
    .filter((p) => p.material !== null || p.shape !== null);
}

function mapGreen(p: Json): GreenScore {
  const data = asRecord(pick(p.environmental_score_data, p.ecoscore_data));
  const grades = asRecord(data?.grades);
  const scores = asRecord(data?.scores);
  const adj = asRecord(data?.adjustments);
  const production = asRecord(adj?.production_system);
  const origins = asRecord(adj?.origins_of_ingredients);
  const packaging = asRecord(adj?.packaging);
  const species = asRecord(adj?.threatened_species);

  const worldGrade = normaliseGreenGrade(pick(grades?.world, p.environmental_score_grade, p.ecoscore_grade));
  const worldScore = normaliseScore(pick(scores?.world, p.environmental_score_score, p.ecoscore_score));
  const countryGrade = normaliseGreenGrade(grades?.be);
  const countryScore = normaliseScore(scores?.be);
  const display = displayGreen({ beGrade: countryGrade, beScore: countryScore, worldGrade, worldScore });

  const adjustments: GreenAdjustments = {
    labels: asNumber(production?.value),
    origins: asNumber(pick(asRecord(origins?.values)?.be, origins?.value)),
    packaging: asNumber(packaging?.value),
    threatenedSpecies: asNumber(species?.value),
  };

  const warnings = [production, origins, packaging, species]
    .map((a) => asText(a?.warning))
    .filter((w): w is string => w !== null);

  const missingObj = asRecord(data?.missing);
  const missing = missingObj ? Object.keys(missingObj).filter((k) => missingObj[k] === 1) : [];
  const misc = asTags(p.misc_tags);
  const estimated =
    data?.missing_data_warning === 1 || misc.includes("en:environmental-score-missing-data-warning") || missing.length > 0;

  return {
    status: display.grade !== null ? "known" : "unknown",
    display,
    grade: worldGrade,
    score: worldScore,
    countryScore,
    countryGrade,
    baseline: mapBaseline(asRecord(data?.agribalyse)),
    adjustments,
    bonusLabels: asTags(production?.labels),
    threatenedIngredient: asText(species?.ingredient),
    warnings: [...new Set(warnings)],
    missing,
    estimated,
  };
}

const LEVELS = new Set(["low", "moderate", "high"]);
const MISC_FLAG_PREFIXES = ["en:environmental-score-", "en:ecoscore-", "en:nutriscore-", "en:nutrition-"];

function dataFlags(p: Json): string[] {
  const states = asTags(p.states_tags).filter((t) => t.endsWith("-to-be-completed") || t.endsWith("-completed"));
  const misc = asTags(p.misc_tags).filter((t) => MISC_FLAG_PREFIXES.some((pre) => t.startsWith(pre)));
  return [...states, ...misc];
}

/** v3.6 product envelope (or a bare product object) -> Product. */
export function mapProduct(raw: unknown, requestedCode: string): Product {
  const env = asRecord(raw) ?? {};
  const p = asRecord(env.product) ?? env;
  const code = safeCode(pick(p.code, env.code), requestedCode);
  const nutri = normaliseNutriGrade(p.nutriscore_grade, p.nutrition_grades);
  const nova = asNumber(p.nova_group);
  const levelsRaw = asRecord(p.nutrient_levels) ?? {};
  const nutrientLevels: Product["nutrientLevels"] = {};
  for (const [k, v] of Object.entries(levelsRaw)) {
    if (typeof v === "string" && LEVELS.has(v)) nutrientLevels[k] = v as "low" | "moderate" | "high";
  }
  const data = asRecord(pick(p.environmental_score_data, p.ecoscore_data));
  return {
    code,
    name: asText(p.product_name),
    brand: firstBrand(p.brands),
    quantityText: asText(p.quantity),
    quantityGrams: quantityGrams(p.product_quantity),
    image: safeImage(p.image_front_small_url),
    categories: asTags(p.categories_tags),
    labels: asTags(p.labels_tags),
    origins: asTags(p.origins_tags),
    green: mapGreen(p),
    nutri: { status: nutri.status, grade: nutri.grade, score: asNumber(p.nutriscore_score) },
    nova: nova === 1 || nova === 2 || nova === 3 || nova === 4 ? nova : null,
    nutrientLevels,
    allergens: asTags(p.allergens_tags),
    ingredientsAnalysis: asTags(p.ingredients_analysis_tags),
    packaging: mapPackaging(asRecord(asRecord(data?.adjustments)?.packaging), p.packagings),
    dataFlags: dataFlags(p),
    offUrl: offProductPage(code),
  };
}

/** true when a v3.6 envelope says product_not_found (normally sent with HTTP 404). */
export function isProductNotFound(raw: unknown): boolean {
  const env = asRecord(raw);
  return asRecord(env?.result)?.id === "product_not_found" || (env !== null && asRecord(env.product) === null);
}

/* ---------------- search lists ---------------- */

/** One v2 / legacy search product -> ProductSummary (ecoscore_* first, world values only). Null without a code. */
export function mapSummary(raw: unknown): ProductSummary | null {
  const p = asRecord(raw);
  if (!p || typeof p.code !== "string" || !/^\d{1,20}$/.test(p.code)) return null;
  // ecoscore_data is not requested by our search fields; the fallback covers responses that only carry it
  // (the sort sample in docs/samples has no top level ecoscore_grade).
  const data = asRecord(pick(p.ecoscore_data, p.environmental_score_data));
  const grade = normaliseGreenGrade(pick(p.ecoscore_grade, p.environmental_score_grade, asRecord(data?.grades)?.world, data?.grade));
  const score = normaliseScore(pick(p.ecoscore_score, p.environmental_score_score, asRecord(data?.scores)?.world, data?.score));
  const nutri = normaliseNutriGrade(p.nutriscore_grade, p.nutrition_grades);
  return {
    code: p.code,
    name: asText(p.product_name),
    brand: firstBrand(p.brands),
    quantityText: asText(p.quantity),
    quantityGrams: quantityGrams(p.product_quantity),
    image: safeImage(p.image_front_small_url),
    green: { status: grade !== null ? "known" : "unknown", grade, score: grade !== null ? score : null },
    nutri,
    labels: asTags(p.labels_tags),
    offUrl: offProductPage(p.code),
  };
}

export function mapSearch(raw: unknown): { total: number; items: ProductSummary[] } {
  const body = (asRecord(raw) ?? {}) as RawSearchBody;
  const items = (Array.isArray(body.products) ? body.products : [])
    .map(mapSummary)
    .filter((s): s is ProductSummary => s !== null);
  const count = asNumber(body.count);
  return { total: count !== null && count >= 0 ? Math.floor(count) : items.length, items };
}

/** v2 taxonomy body -> parents of `tag` (empty when the tag is not in the body). */
export function mapTaxonomyParents(raw: unknown, tag: string): string[] {
  const body = (asRecord(raw) ?? {}) as RawTaxonomyBody;
  return asTags(asRecord(body[tag])?.parents);
}
