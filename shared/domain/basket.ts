/**
 * Basket scoring (owner: Kai, frontend-engineer). Pure function, no I/O.
 * Formulas: docs/specs/green-score-rules.md (Sven). Draft method: docs/07 section 3.6
 * (weight = quantityGrams x units, weighted average over scored items, grade from
 * shared/domain/grade.ts, coverage, CO2 = co2PerKg x weight in kg, default weight flag).
 * Unit tests must use the worked examples from green-score-rules.md.
 */
import type { BasketItem, BasketScore } from "../model";

/** Placeholder until docs/specs/green-score-rules.md fixes it (doc 07 suggests 500 g). */
export const DEFAULT_ITEM_WEIGHT_GRAMS = 500;

export function scoreBasket(_items: readonly BasketItem[]): BasketScore {
  throw new Error("Not implemented: scoreBasket (see docs/specs/green-score-rules.md)");
}
