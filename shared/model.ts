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

export interface GreenScore {
  status: Exclude<ScoreStatus, "not-applicable">;
  /** environmental_score_grade ?? ecoscore_grade, normalised. null when unknown. */
  grade: GreenGrade | null;
  /** environmental_score_score ?? ecoscore_score. Can be below 0 or above 100 (doc 04). */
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
  /** environmental_score_data.missing_data_warning === 1: show the score as an estimate. */
  estimated: boolean;
}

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
   * Data completeness flags used to explain missing scores (doc 04 "When there is no Green-Score").
   * Subset of states_tags ending in "-to-be-completed" or "-completed", plus misc_tags starting with
   * "en:environmental-score-" or "en:ecoscore-".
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
  green: { status: "known" | "unknown"; grade: GreenGrade | null; score: number | null };
  nutri: { status: ScoreStatus; grade: NutriGrade | null };
  labels: string[];
  offUrl: string;
}

/** One greener alternative (GET /api/alternatives/:code). */
export interface Alternative extends ProductSummary {
  /** alternative.green.score minus the original product's green.score (always > 0). */
  scoreGain: number;
  /** Labels the alternative has and the original lacks, e.g. ["en:organic"]. Copy turns them into "what is better". */
  extraLabels: string[];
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
  greenGrade: GreenGrade | null;
  greenScore: number | null;
  nutriGrade: NutriGrade | null;
  /** green.baseline.co2PerKg */
  co2PerKg: number | null;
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

/** Output of shared/domain/basket.ts scoreBasket(). Formulas: docs/specs/green-score-rules.md. */
export interface BasketScore {
  /** Weighted average Green-Score over scored items; null when no item has a score. */
  score: number | null;
  grade: GreenGrade | null;
  coverage: { scored: number; total: number };
  /** Total kg CO2 eq over items with co2PerKg; null when none has it. */
  co2Kg: number | null;
  /** true when at least one item used the default weight because quantityGrams was missing. */
  usedDefaultWeight: boolean;
}
