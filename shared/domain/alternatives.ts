/**
 * Greener alternatives logic (owner: Felix, off-data-engineer). Pure functions, no I/O.
 * Recipe: docs/03 "Recipe: greener alternatives" and docs/07 section 3.5.
 * Nutri-Score guardrail: docs/specs/nutrition-rules.md (Nora). Ranking rules:
 * docs/specs/green-score-rules.md (Sven).
 */
import type { Alternative, ProductSummary } from "../model";

/**
 * Candidate category tags, most specific first: only "en:" tags, noise and very general
 * tags removed (doc 03 "Picking the category"). The server tries at most two searches.
 */
export function pickCategories(_categoriesTags: readonly string[]): string[] {
  throw new Error("Not implemented: pickCategories");
}

/**
 * Keep candidates with a known score strictly above the original, drop the original code,
 * deduplicate by name and brand, sort by Green-Score then Nutri-Score, return at most `limit`.
 */
export function rankAlternatives(
  _original: { code: string; greenScore: number | null; labels: readonly string[] },
  _candidates: readonly ProductSummary[],
  _limit: number,
): Alternative[] {
  throw new Error("Not implemented: rankAlternatives");
}
