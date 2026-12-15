/**
 * GreenCart internal product model (owner: Ada, solution-architect).
 *
 * Based on docs/07-greencart-build-plan.md section 4. These types are the ONLY
 * product shapes the frontend ever sees. Raw Open Food Facts field names
 * (environmental_score_*, ecoscore_*, product_quantity, ...) stay in server/off/.
 *
 * Conventions
 * - Unknown or missing data is `null` (scalars) or `[]` (lists); never `undefined`.
 * - Tags keep the Open Food Facts canonical id with language prefix, e.g. "en:organic".
 *   Tags are values, not field names, so they may reach the frontend.
 * - Numbers are numbers (product_quantity "400" becomes 400).
 */

/** Green-Score grades A+ to F (doc 04). The API may send "a+" or "a-plus"; we store "a-plus". */
export type GreenGrade = "a-plus" | "a" | "b" | "c" | "d" | "e" | "f";

/** Nutri-Score grades (doc 05). */
export type NutriGrade = "a" | "b" | "c" | "d" | "e";

/**
 * Why a score is or is not shown.
 * - known: a proper grade was sent by Open Food Facts.
 * - unknown: no grade (missing data, "unknown", null).
 * - not-applicable: Open Food Facts says the score does not apply (Nutri-Score only in practice).
 */
export type ScoreStatus = "known" | "unknown" | "not-applicable";

/** CO2 per lifecycle stage, kg CO2 eq per kg of product (environmental_score_data.agribalyse.co2_*). */
export interface Co2Stages {
  agriculture: number | null;
  processing: number | null;
  packaging: number | null;
  transportation: number | null;
  distribution: number | null;
  consumption: number | null;
}

/** Category life cycle baseline (Agribalyse). */
export interface GreenBaseline {
  /** agribalyse.score, 0 to 100. */
  score: number | null;
  /** agribalyse.name_en, e.g. "Chocolate spread with hazelnuts". */
  category: string | null;
  /** agribalyse.co2_total, kg CO2 eq per kg of product. */
  co2PerKg: number | null;
  co2Stages: Co2Stages;
}

/**
 * Bonus and malus points (environmental_score_data.adjustments.*.value).
 * `origins` prefers the Belgian value (origins_of_ingredients.values.be) and falls back to `value`.
 * null means Open Food Facts sent no value for that adjustment.
 */
export interface GreenAdjustments {
  labels: number | null;
  origins: number | null;
  packaging: number | null;
  threatenedSpecies: number | null;
}

/** Which context a displayed Green-Score comes from (green-score-rules 1.4). */
export type GreenBasis = "be" | "world";

/**
 * The grade and score the UI shows, chosen with shared/domain/grade.ts displayGreen():
 * Belgian grade and score when both exist, else world grade and score, else nulls.
 * Grade and score always come from the same context.
 */
export interface GreenDisplay {
  grade: GreenGrade | null;
  score: number | null;
  basis: GreenBasis | null;
}

export interface GreenScore {
  /** known when display.grade is not null. */
  status: Exclude<ScoreStatus, "not-applicable">;
  /** What the product page and basket show (Belgian first). Alternatives compare world `score` instead. */
  display: GreenDisplay;
  /** World grade: environmental_score_grade ?? ecoscore_grade, normalised. null when unknown. */
  grade: GreenGrade | null;
  /** World score: environmental_score_score ?? ecoscore_score. Can be below 0 or above 100 (doc 04). Basis for alternatives. */
  score: number | null;
  /** environmental_score_data.scores.be (only on full product reads). */
  countryScore: number | null;
  /** environmental_score_data.grades.be, normalised (only on full product reads). */
  countryGrade: GreenGrade | null;
  baseline: GreenBaseline | null;
  adjustments: GreenAdjustments;
  /** Labels that earned the production system bonus (adjustments.production_system.labels). */
  bonusLabels: string[];
  /** Ingredient behind the threatened species malus, e.g. "en:palm-oil" (adjustments.threatened_species.ingredient). */
  threatenedIngredient: string | null;
  /** Warning ids from the adjustments, e.g. "origins_are_100_percent_unknown", "no_label", "unscored_shape". */
  warnings: string[];
  /** Keys of environmental_score_data.missing with value 1, e.g. ["labels","origins","packagings"]. */
  missing: string[];
  /**
   * Show the score as an estimate (green-score-rules 1.5): missing_data_warning === 1, or misc_tags has
   * "en:environmental-score-missing-data-warning", or any key of environmental_score_data.missing is 1.
   */
  estimated: boolean;
}

/** status "known" is what nutrition-rules.md calls "graded". */
export interface NutriScore {
  status: ScoreStatus;
  grade: NutriGrade | null;
  score: number | null;
}

export interface PackagingPart {
  /** e.g. "en:glass"; from packagings[].material (string or {id}). */
  material: string | null;
  /** e.g. "en:jar"; from packagings[].shape (string or {id}). */
  shape: string | null;
}

/** Full product, returned by GET /api/product/:code. */
export interface Product {
  /** Normalised barcode as returned by Open Food Facts (it may differ from the typed code). */
  code: string;
  name: string | null;
  brand: string | null;
  /** Text on the pack, e.g. "400 g" (quantity). */
  quantityText: string | null;
  /** Numeric grams or millilitres (product_quantity parsed as number). */
  quantityGrams: number | null;
  /** 200 px front image (image_front_small_url). CC BY-SA: needs attribution. */
  image: string | null;
  categories: string[];
  labels: string[];
  origins: string[];
  green: GreenScore;
  nutri: NutriScore;
  /** nova_group 1 to 4. */
  nova: 1 | 2 | 3 | 4 | null;
  /** nutrient_levels, e.g. { fat: "high", sugars: "high" }. Rules in docs/specs/nutrition-rules.md. */
  nutrientLevels: Record<string, "low" | "moderate" | "high">;
  allergens: string[];
  /** ingredients_analysis_tags, e.g. "en:palm-oil", "en:vegan-status-unknown". */
  ingredientsAnalysis: string[];
  packaging: PackagingPart[];
  /**
   * Flags used to explain missing or estimated scores (doc 04, green-score-rules 1.5 and 1.7,
   * nutrition-rules 1.3 and 1.4). Subset of states_tags ending in "-to-be-completed" or "-completed",
   * plus misc_tags starting with "en:environmental-score-", "en:ecoscore-", "en:nutriscore-" or "en:nutrition-".
   */
  dataFlags: string[];
  /** https://world.openfoodfacts.org/product/{code} (attribution link, doc 06). */
  offUrl: string;
}

/**
 * Light product used in lists (search results, alternatives).
 * Built from v2 / legacy search responses, which only have ecoscore_* names and no breakdown,
 * so there is no baseline, no country score and no CO2 here.
 */
export interface ProductSummary {
  code: string;
  name: string | null;
  brand: string | null;
  quantityText: string | null;
  quantityGrams: number | null;
  image: string | null;
  /** World grade and score only (search results carry no Belgian score). */
  green: { status: "known" | "unknown"; grade: GreenGrade | null; score: number | null };
  nutri: { status: ScoreStatus; grade: NutriGrade | null };
  labels: string[];
  offUrl: string;
}

/** Card flag from the Nutri-Score guardrail (nutrition-rules 4.1, cases G2 to G7). */
export type NutriComparison = "one_lower" | "same" | "better" | "unknown" | "not_applicable" | "no_comparison";

/** One greener alternative (GET /api/alternatives/:code). */
export interface Alternative extends ProductSummary {
  /** World score minus the original's world score; at least MIN_GAIN_POINTS (green-score-rules 3.3). */
  scoreGain: number;
  /** Environmental labels the alternative has and the original lacks (green-score-rules 3.6). */
  extraLabels: string[];
  /** Search tier that found it: 1 = category + Belgium, 2 = category worldwide, 3 = parent category + Belgium. */
  tier: 1 | 2 | 3;
  nutriComparison: NutriComparison;
}

/* ------------------------------------------------------------------ */
/* Basket (frontend only, stored in localStorage; no server endpoint)  */
/* ------------------------------------------------------------------ */

/**
 * Snapshot of the product facts the basket needs, copied from a full Product when the item is added.
 * The basket is scored from snapshots, so it works offline and costs no Open Food Facts calls (ADR 003).
 */
export interface BasketSnapshot {
  name: string | null;
  brand: string | null;
  image: string | null;
  quantityGrams: number | null;
  /** Product.green.display (Belgian first), green-score-rules 4.1. */
  greenGrade: GreenGrade | null;
  greenScore: number | null;
  greenBasis: GreenBasis | null;
  /** Product.green.estimated (backlog GC-08 criterion 7). */
  greenEstimated: boolean;
  nutriGrade: NutriGrade | null;
  /** green.baseline.co2PerKg */
  co2PerKg: number | null;
  /**
   * First item of the alternatives list when it was already loaded at add time, else null.
   * Lets the basket compute the best swap (green-score-rules 4.6) without any Open Food Facts call.
   */
  topAlternative: { code: string; name: string | null; greenGrade: GreenGrade | null; greenScore: number } | null;
}

export interface BasketItem {
  code: string;
  /** Whole units, 1 to 99. */
  units: number;
  /** ISO 8601 date when the snapshot was taken. */
  snapshotAt: string;
  snapshot: BasketSnapshot;
}

/** localStorage key "greencart.basket.v1" holds this object as JSON. */
export interface StoredBasket {
  version: 1;
  items: BasketItem[];
}

/** Output of shared/domain/basket.ts scoreBasket(). Formulas: docs/specs/green-score-rules.md section 4. */
export interface BasketScore {
  /** Unrounded weighted average (4.2); null when no item has a score. */
  rawScore: number | null;
  /** Math.round(rawScore): the number shown. */
  score: number | null;
  /** greenGradeFromScore(score), from the rounded score. */
  grade: GreenGrade | null;
  /** Lines, not units (4.3). */
  coverage: { scored: number; total: number };
  /** scored / total below 0.5 (4.3). */
  lowCoverage: boolean;
  /** Any scored item is estimated or uses an estimated weight (backlog GC-08). */
  estimated: boolean;
  /** true when at least one item used the default weight because quantityGrams was missing. */
  usedDefaultWeight: boolean;
  /** Total kg CO2 eq over items with co2PerKg (4.4); null when none has it. */
  co2Kg: number | null;
  co2Coverage: { withCo2: number; total: number };
  /** co2Kg / 0.19 (4.4). */
  carKm: number | null;
  biggestImpact: { code: string; co2Kg: number; share: number } | null;
  bestSwap: { code: string; alternativeCode: string; newScore: number; newGrade: GreenGrade } | null;
}
