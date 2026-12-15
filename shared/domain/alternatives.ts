/**
 * Greener alternatives logic (owner: Felix, off-data-engineer). Pure functions, no I/O.
 * Rules: docs/specs/green-score-rules.md section 3 (category, tiers, MIN_GAIN_POINTS, sort, dedupe,
 * "what is better") and docs/specs/nutrition-rules.md section 4 (guardrail, tie breaker).
 * The route (server/routes/alternatives.ts) does the searches; these functions only decide.
 */
import type { Alternative, NutriGrade, ProductSummary, ScoreStatus } from "../model";

/** green-score-rules 3.1; extend only with a note in that spec. */
export const CATEGORY_DENYLIST: readonly string[] = [
  "en:plant-based-foods-and-beverages",
  "en:beverages",
  "en:breakfasts",
  "en:snacks",
];

/** green-score-rules 3.3 [Sven decision]. */
export const MIN_GAIN_POINTS = 5;

/** Tier 1 category: last "en:" tag not in the denylist, or null (green-score-rules 3.1). */
export function pickCategory(_categoriesTags: readonly string[]): string | null {
  throw new Error("Not implemented: pickCategory");
}

/** Tier 3 category: first "en:" parent not in the denylist, from the taxonomy response (green-score-rules 3.1). */
export function pickParentCategory(_parents: readonly string[]): string | null {
  throw new Error("Not implemented: pickParentCategory");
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

/**
 * Filter (score gain >= MIN_GAIN_POINTS, not the same code or name+brand, guardrail), sort
 * (tier, score, Nutri-Score, code), dedupe by name+brand, take `limit`. Candidates accumulate over tiers.
 */
export function rankAlternatives(
  _original: AlternativeOriginal,
  _candidates: readonly { summary: ProductSummary; tier: 1 | 2 | 3 }[],
  _limit: number,
): Alternative[] {
  throw new Error("Not implemented: rankAlternatives");
}
