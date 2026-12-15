/**
 * Basket scoring (owner: Kai, frontend-engineer). Pure function, no I/O.
 * Formulas: docs/specs/green-score-rules.md section 4 (Sven) and backlog GC-08, GC-09, GC-14.
 * Draft method: docs/07 section 3.6
 * (weight = quantityGrams x units, weighted average over scored items, grade from
 * shared/domain/grade.ts, coverage, CO2 = co2PerKg x weight in kg, default weight flag).
 * Unit tests must use the worked examples from green-score-rules.md.
 */
import type { BasketItem, BasketScore } from "../model";

/** green-score-rules 4.1 (DEFAULT_WEIGHT_G_PER_UNIT). */
export const DEFAULT_ITEM_WEIGHT_GRAMS = 500;

export function scoreBasket(_items: readonly BasketItem[]): BasketScore {
  throw new Error("Not implemented: scoreBasket (see docs/specs/green-score-rules.md)");
}
