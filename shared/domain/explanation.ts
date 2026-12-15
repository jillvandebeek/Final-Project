/**
 * "Why this score" builder (owner: Kai, frontend-engineer). Pure function, no I/O.
 * Turns Product.green into ordered, language neutral parts; UI copy (src/content) turns
 * each part into text. Rules and thresholds: docs/specs/green-score-rules.md section 2 (Sven);
 * structure: docs/07 section 3.4. Never put user facing sentences in this file.
 *
 * Limits of the internal model (shared/model.ts) that this builder lives with:
 * - warnings are one flat list (not per adjustment); the warning ids are distinct enough to map back.
 * - no transport / policy split, no aggregated origins, no non recyclable count: those optional
 *   add ons of green-score-rules 2.4 and 2.5 are not shown.
 */
import type { Co2Stages, GreenGrade, Product } from "../model";
import { greenGradeFromScore } from "./grade";

/** green-score-rules 2.8 CONFIG KG_CO2E_PER_KM_PETROL_CAR. */
export const KG_CO2E_PER_KM_PETROL_CAR = 0.19;
/** green-score-rules 2.7: bonuses are capped at +25 (doc 04). */
export const BONUS_CAP_POINTS = 25;

export type Marker = "positive" | "negative" | "neutral" | "unknown";
/** Kept for older imports. */
export type Sentiment = Marker;

export type Co2StageKey = keyof Co2Stages;
export type MissingDataKey = "labels" | "origins" | "packagings" | "ingredients";

/** 1.7 reasons when there is no grade, in display order. */
export type NoGradeReason =
  | "categoriesToBeCompleted"
  | "categoriesCompleted"
  | "labelsToBeCompleted"
  | "originsToBeCompleted"
  | "packagingToBeCompleted"
  | "fallback";

export interface BaselinePart {
  kind: "baseline";
  marker: Marker;
  /** null: no Agribalyse category data (orchestrator decision: show the row with "no category data"). */
  data: { score: number; grade: GreenGrade; category: string | null } | null;
}

export interface Co2StagePart {
  kind: "co2Stage";
  stage: Co2StageKey;
  /** Whole percent of co2_total. */
  share: number;
}

export interface LabelsPart {
  kind: "labels";
  marker: Marker;
  points: number | null;
  /** Label tags that earned the bonus (production_system.labels). */
  labels: string[];
  /** D.missing.labels === 1. */
  missingData: boolean;
}

export interface OriginsPart {
  kind: "origins";
  marker: Marker;
  points: number | null;
  /** origins_are_100_percent_unknown warning, or no origins data at all. */
  unknownOrigin: boolean;
}

export interface PackagingExplanationPart {
  kind: "packaging";
  marker: Marker;
  points: number | null;
  /** Material and shape tags, e.g. { material: "en:glass", shape: "en:jar" }. */
  materials: { material: string | null; shape: string | null }[];
  /** A packaging warning was sent (unscored_shape, unspecified_material, packaging_data_missing). */
  incomplete: boolean;
  /** Shapes whose material is en:unknown. */
  unknownMaterialShapes: string[];
}

export interface SpeciesPart {
  kind: "threatenedSpecies";
  marker: Marker;
  points: number | null;
  ingredient: string | null;
}

export interface TotalPart {
  kind: "total";
  /** Raw display score (not clamped; the equation must add up). */
  score: number;
  grade: GreenGrade;
  /** null when the parts do not add up to the score (never print a wrong equation, 2.7). */
  equation: {
    baseline: number;
    labels: number;
    origins: number;
    packaging: number;
    species: number;
    cap: number | null;
  } | null;
}

export interface Co2Part {
  kind: "co2";
  /** null: no category CO2 data. */
  data: {
    perKg: number;
    /** null when the pack size is unknown (show per kg only). */
    perPackKg: number | null;
    carKm: number | null;
  } | null;
}

export type ExplanationPart =
  | BaselinePart
  | Co2StagePart
  | LabelsPart
  | OriginsPart
  | PackagingExplanationPart
  | SpeciesPart
  | TotalPart
  | Co2Part;

export type ExplanationKind = ExplanationPart["kind"];

export interface Explanation {
  /** false when there is no Green-Score; the UI then shows reasons instead of parts. */
  hasScore: boolean;
  estimated: boolean;
  /** Known missing data keys in display order (2.9). */
  missing: MissingDataKey[];
  /** Empty when hasScore is false. */
  parts: ExplanationPart[];
  /** Up to 3 reasons (1.7), only when hasScore is false. */
  reasons: NoGradeReason[];
}

const STAGES: readonly Co2StageKey[] = [
  "agriculture",
  "processing",
  "packaging",
  "transportation",
  "distribution",
  "consumption",
];
const MISSING_ORDER: readonly MissingDataKey[] = ["labels", "origins", "packagings", "ingredients"];
const PACKAGING_WARNINGS = new Set(["unscored_shape", "unspecified_material", "packaging_data_missing"]);

function baselineMarker(grade: GreenGrade): Marker {
  if (grade === "a-plus" || grade === "a" || grade === "b") return "positive";
  if (grade === "c") return "neutral";
  return "negative";
}

function signMarker(v: number): Marker {
  return v > 0 ? "positive" : v < 0 ? "negative" : "neutral";
}

/** 2.3 part 2a: biggest CO2 stage, or null. */
export function biggestCo2Stage(product: Product): Co2StagePart | null {
  const b = product.green.baseline;
  if (!b || b.co2PerKg === null || b.co2PerKg <= 0) return null;
  let top: { stage: Co2StageKey; value: number } | null = null;
  for (const stage of STAGES) {
    const v = b.co2Stages[stage];
    if (v !== null && (top === null || v > top.value)) top = { stage, value: v };
  }
  if (!top) return null;
  return { kind: "co2Stage", stage: top.stage, share: Math.round((100 * top.value) / b.co2PerKg) };
}

/** 2.8: CO2 per kg and per pack, with the car comparison. */
export function co2Fact(co2PerKg: number | null, quantityGrams: number | null): Co2Part["data"] {
  if (co2PerKg === null || !Number.isFinite(co2PerKg) || co2PerKg <= 0) return null;
  const validQty = quantityGrams !== null && Number.isFinite(quantityGrams) && quantityGrams > 0;
  const perPackKg = validQty ? (co2PerKg * quantityGrams) / 1000 : null;
  return {
    perKg: co2PerKg,
    perPackKg,
    carKm: perPackKg === null ? null : perPackKg / KG_CO2E_PER_KM_PETROL_CAR,
  };
}

/** 1.7: reasons for a missing grade from states_tags / misc_tags (Product.dataFlags). Max 3. */
export function noGradeReasons(product: Product): NoGradeReason[] {
  const f = new Set(product.dataFlags);
  const out: NoGradeReason[] = [];
  if (f.has("en:categories-to-be-completed")) out.push("categoriesToBeCompleted");
  if (f.has("en:categories-completed") && product.green.display.grade === null) out.push("categoriesCompleted");
  if (f.has("en:labels-to-be-completed")) out.push("labelsToBeCompleted");
  if (f.has("en:origins-to-be-completed")) out.push("originsToBeCompleted");
  if (f.has("en:packaging-to-be-completed") || f.has("en:packaging-photo-to-be-selected")) {
    out.push("packagingToBeCompleted");
  }
  return out.length === 0 ? ["fallback"] : out.slice(0, 3);
}

export function buildExplanation(product: Product): Explanation {
  const green = product.green;
  const missing = MISSING_ORDER.filter((k) => green.missing.includes(k));
  const grade = green.display.grade;
  if (grade === null) {
    return { hasScore: false, estimated: false, missing: [], parts: [], reasons: noGradeReasons(product) };
  }

  const warnings = new Set(green.warnings);
  const adj = green.adjustments;
  const baseline = green.baseline;
  const parts: ExplanationPart[] = [];

  // Part 1: category baseline (2.2).
  const baseScore = baseline?.score ?? null;
  if (baseScore !== null) {
    const baseGrade = greenGradeFromScore(baseScore);
    parts.push({
      kind: "baseline",
      marker: baselineMarker(baseGrade),
      data: { score: baseScore, grade: baseGrade, category: baseline?.category ?? null },
    });
  } else {
    parts.push({ kind: "baseline", marker: "unknown", data: null });
  }

  // Part 2a: biggest CO2 stage (context, no marker).
  const stage = biggestCo2Stage(product);
  if (stage) parts.push(stage);

  // Part 2b: labels.
  parts.push({
    kind: "labels",
    marker: adj.labels === null ? "unknown" : signMarker(adj.labels),
    points: adj.labels,
    labels: green.bonusLabels,
    missingData: green.missing.includes("labels"),
  });

  // Part 3: origins (2.4). The 100 percent unknown warning overrides the value's sign.
  const originsUnknown = warnings.has("origins_are_100_percent_unknown") || adj.origins === null;
  parts.push({
    kind: "origins",
    marker: originsUnknown ? "unknown" : signMarker(adj.origins as number),
    points: adj.origins,
    unknownOrigin: originsUnknown,
  });

  // Part 4: packaging (2.5).
  const pv = adj.packaging;
  const packMarker: Marker =
    pv === null || warnings.has("packaging_data_missing")
      ? "unknown"
      : pv >= -5
        ? "positive"
        : pv >= -9
          ? "neutral"
          : "negative";
  parts.push({
    kind: "packaging",
    marker: packMarker,
    points: pv,
    materials: product.packaging.map((p) => ({ material: p.material, shape: p.shape })),
    incomplete: green.warnings.some((w) => PACKAGING_WARNINGS.has(w)),
    unknownMaterialShapes: product.packaging
      .filter((p) => p.material === "en:unknown" && p.shape !== null)
      .map((p) => p.shape as string),
  });

  // Part 5: threatened species (2.6). `{}` arrives as null and means "none detected".
  const sv = adj.threatenedSpecies;
  const speciesMarker: Marker =
    sv !== null && sv < 0 ? "negative" : warnings.has("ingredients_missing") ? "unknown" : "neutral";
  parts.push({ kind: "threatenedSpecies", marker: speciesMarker, points: sv, ingredient: green.threatenedIngredient });

  // Part 6: total (2.7).
  const score = green.display.score;
  if (score !== null) {
    parts.push({ kind: "total", score, grade, equation: buildEquation(baseScore, adj, score) });
  }

  // Part 7: CO2 fact (2.8).
  parts.push({ kind: "co2", data: co2Fact(baseline?.co2PerKg ?? null, product.quantityGrams) });

  return { hasScore: true, estimated: green.estimated, missing, parts, reasons: [] };
}

function buildEquation(
  baseScore: number | null,
  adj: Product["green"]["adjustments"],
  score: number,
): TotalPart["equation"] {
  if (baseScore === null) return null;
  const labels = adj.labels ?? 0;
  const origins = adj.origins ?? 0;
  const packaging = adj.packaging ?? 0;
  const species = adj.threatenedSpecies ?? 0;
  const sum = baseScore + labels + origins + packaging + species;
  if (Math.abs(sum - score) <= 0.5) return { baseline: baseScore, labels, origins, packaging, species, cap: null };
  const bonus = labels + Math.max(origins, 0);
  if (bonus > BONUS_CAP_POINTS) {
    const cap = BONUS_CAP_POINTS - bonus;
    if (Math.abs(sum + cap - score) <= 0.5) return { baseline: baseScore, labels, origins, packaging, species, cap };
  }
  console.warn("explanation: parts do not add up to the score; equation hidden");
  return null;
}
