/**
 * Greener alternatives logic (owner: Felix, off-data-engineer). Pure functions, no I/O.
 * Rules: docs/specs/green-score-rules.md section 3 (category, tiers, MIN_GAIN_POINTS, sort, dedupe,
 * "what is better") and docs/specs/nutrition-rules.md section 4 (guardrail, tie breaker).
 * The route (server/routes/alternatives.ts) does the searches; these functions only decide.
 */
import type { Alternative, NutriComparison, NutriGrade, ProductSummary, ScoreStatus } from "../model";

/** green-score-rules 3.1; extend only with a note in that spec. */
export const CATEGORY_DENYLIST: readonly string[] = [
  "en:plant-based-foods-and-beverages",
  "en:beverages",
  "en:breakfasts",
  "en:snacks",
];

/** green-score-rules 3.3 [Sven decision]. */
export const MIN_GAIN_POINTS = 5;

/**
 * nudge-review P11 (orchestrator decision): "one of the highest in this category" only when at least
 * this many OTHER scored products were compared and none scores higher.
 */
export const AMONG_HIGHEST_MIN_COMPARED = 3;

/** Only plain English canonical tags may become an upstream filter value (also a security rule). */
const SAFE_CATEGORY = /^en:[a-z0-9-]+$/;

function usableCategory(tag: string): boolean {
  return SAFE_CATEGORY.test(tag) && !CATEGORY_DENYLIST.includes(tag);
}

/** Tier 1 category: last "en:" tag not in the denylist, or null (green-score-rules 3.1). */
export function pickCategory(categoriesTags: readonly string[]): string | null {
  const candidates = categoriesTags.filter(usableCategory);
  return candidates[candidates.length - 1] ?? null;
}

/** Tier 3 category: first "en:" parent not in the denylist, from the taxonomy response (green-score-rules 3.1). */
export function pickParentCategory(parents: readonly string[]): string | null {
  return parents.find(usableCategory) ?? null;
}

export interface AlternativeOriginal {
  code: string;
  name: string | null;
  brand: string | null;
  /** World score (green-score-rules 3.4). */
  greenScore: number | null;
  labels: readonly string[];
  nutri: { status: ScoreStatus; grade: NutriGrade | null };
}

export type AlternativeCandidate = { summary: ProductSummary; tier: 1 | 2 | 3 };

/** green-score-rules 3.3 norm(): lowercase, NFD, no diacritics, punctuation to space, collapsed. */
export function normaliseText(s: string | null): string {
  return (s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function productKey(name: string | null, brand: string | null): string {
  return `${normaliseText(name)}|${normaliseText(brand)}`;
}

const NUTRI_RANK: Record<NutriGrade, number> = { a: 1, b: 2, c: 3, d: 4, e: 5 };

/** nutrition-rules 4.1 cases G1 to G7. null = excluded (G1). */
export function compareNutri(
  original: { status: ScoreStatus; grade: NutriGrade | null },
  candidate: { status: ScoreStatus; grade: NutriGrade | null },
): NutriComparison | null {
  if (original.status !== "known" || original.grade === null) return "no_comparison"; // G7
  if (candidate.status === "not-applicable") return "not_applicable"; // G6
  if (candidate.status !== "known" || candidate.grade === null) return "unknown"; // G5
  const diff = NUTRI_RANK[candidate.grade] - NUTRI_RANK[original.grade];
  if (diff >= 2) return null; // G1
  if (diff === 1) return "one_lower"; // G2
  return diff === 0 ? "same" : "better"; // G3, G4
}

/** Label groups that earn a Green-Score bonus and are seen in docs/samples (green-score-rules 3.6). */
export const LABEL_GROUPS: Readonly<Record<"organic" | "fair-trade", readonly string[]>> = {
  organic: ["en:organic", "en:eu-organic", "fr:ab-agriculture-biologique"],
  "fair-trade": ["en:fair-trade", "en:fairtrade-international", "en:max-havelaar"],
};

/**
 * Label GROUP ids ("organic", "fair-trade") the candidate carries and the original does not.
 * Groups, not raw tags, so "en:organic" + "en:eu-organic" give one "organic" entry.
 */
export function extraLabelGroups(originalLabels: readonly string[], candidateLabels: readonly string[]): string[] {
  return Object.entries(LABEL_GROUPS)
    .filter(([, tags]) => tags.some((t) => candidateLabels.includes(t)) && !tags.some((t) => originalLabels.includes(t)))
    .map(([group]) => group);
}

function nutriSortRank(n: { status: ScoreStatus; grade: NutriGrade | null }): number {
  return n.status === "known" && n.grade !== null ? NUTRI_RANK[n.grade] : 6;
}

function isScored(s: ProductSummary): s is ProductSummary & { green: { score: number } } {
  return s.green.grade !== null && s.green.score !== null;
}

/** Candidates that are other products (not the same code or same name and brand), scored, with a name. */
function comparable(original: AlternativeOriginal, candidates: readonly AlternativeCandidate[]): AlternativeCandidate[] {
  const originalKey = productKey(original.name, original.brand);
  const byCode = new Map<string, AlternativeCandidate>();
  for (const c of candidates) {
    const prev = byCode.get(c.summary.code);
    if (!prev || c.tier < prev.tier) byCode.set(c.summary.code, c); // keep the lowest tier
  }
  return [...byCode.values()].filter(
    (c) =>
      c.summary.code !== original.code &&
      normaliseText(c.summary.name) !== "" &&
      isScored(c.summary) &&
      productKey(c.summary.name, c.summary.brand) !== originalKey,
  );
}

/**
 * Filter (score gain >= MIN_GAIN_POINTS, not the same code or name+brand, guardrail), sort
 * (tier, score, Nutri-Score, code), dedupe by name+brand, take `limit`. Candidates accumulate over tiers.
 * Returns [] when the original has no world score (the route answers no_score before searching).
 */
export function rankAlternatives(
  original: AlternativeOriginal,
  candidates: readonly AlternativeCandidate[],
  limit: number,
): Alternative[] {
  if (original.greenScore === null) return [];
  const base = original.greenScore;
  const kept: Alternative[] = [];
  for (const c of comparable(original, candidates)) {
    const score = c.summary.green.score as number;
    const gain = score - base;
    if (gain < MIN_GAIN_POINTS) continue;
    const nutriComparison = compareNutri(original.nutri, c.summary.nutri);
    if (nutriComparison === null) continue;
    kept.push({
      ...c.summary,
      scoreGain: Math.round(gain * 10) / 10,
      extraLabels: extraLabelGroups(original.labels, c.summary.labels),
      tier: c.tier,
      nutriComparison,
    });
  }
  kept.sort(
    (a, b) =>
      a.tier - b.tier ||
      (b.green.score as number) - (a.green.score as number) ||
      nutriSortRank(a.nutri) - nutriSortRank(b.nutri) ||
      (a.code < b.code ? -1 : a.code > b.code ? 1 : 0),
  );
  const seen = new Set<string>();
  const out: Alternative[] = [];
  for (const alt of kept) {
    const key = productKey(alt.name, alt.brand);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(alt);
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * nudge-review P11: true only when at least AMONG_HIGHEST_MIN_COMPARED other scored products (distinct by
 * name and brand) were compared and none has a higher world score than the original.
 */
export function isAmongHighest(original: AlternativeOriginal, candidates: readonly AlternativeCandidate[]): boolean {
  if (original.greenScore === null) return false;
  const others = comparable(original, candidates);
  const distinct = new Set(others.map((c) => productKey(c.summary.name, c.summary.brand)));
  return distinct.size >= AMONG_HIGHEST_MIN_COMPARED && others.every((c) => (c.summary.green.score as number) <= original.greenScore!);
}
