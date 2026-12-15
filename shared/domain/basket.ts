/**
 * Basket scoring and basket operations (owner: Kai, frontend-engineer). Pure functions, no I/O.
 * Formulas: docs/specs/green-score-rules.md section 4 (Sven) and backlog GC-07, GC-08, GC-09, GC-14.
 * Storage shape: shared/model.ts StoredBasket (ADR 003). Persistence lives in src/lib/basket-storage.ts.
 */
import type { Alternative, BasketItem, BasketScore, BasketSnapshot, GreenGrade, Product } from "../model";
import { greenGradeFromScore } from "./grade";
import { KG_CO2E_PER_KM_PETROL_CAR } from "./explanation";

/** green-score-rules 4.1 (DEFAULT_WEIGHT_G_PER_UNIT). */
export const DEFAULT_ITEM_WEIGHT_GRAMS = 500;
export const MIN_UNITS = 1;
export const MAX_UNITS = 99;
/** ux-flows K14 proposal (50 distinct products); Priya to confirm. */
export const BASKET_MAX_ITEMS = 50;
/** green-score-rules 4.6: a swap must raise the basket by at least 1.0 point (after rounding to 0.1). */
export const MIN_BASKET_SWAP_GAIN = 1;

export interface BasketResult extends BasketScore {
  /** Any item in the CO2 total used the default weight (4.4: "includes estimated weights"). */
  co2UsesDefaultWeight: boolean;
  /** Weight in grams per line, same order as the input, and whether it was the default. */
  lines: { code: string; weightGrams: number; weightEstimated: boolean; scored: boolean }[];
  bestSwap:
    | (NonNullable<BasketScore["bestSwap"]> & {
        /** Raw basket points gained (rounded to 0.1). */
        gain: number;
        alternativeName: string | null;
        alternativeGrade: GreenGrade | null;
        alternativeScore: number;
      })
    | null;
}

export function clampScore(score: number): number {
  return Math.min(100, Math.max(0, score));
}

/** 4.1: grams for one line and whether the default weight was used. */
export function lineWeight(item: Pick<BasketItem, "units" | "snapshot">): { grams: number; estimated: boolean } {
  const q = item.snapshot.quantityGrams;
  if (q !== null && Number.isFinite(q) && q > 0) return { grams: q * item.units, estimated: false };
  return { grams: DEFAULT_ITEM_WEIGHT_GRAMS * item.units, estimated: true };
}

function isScored(s: BasketSnapshot): boolean {
  return s.greenGrade !== null && s.greenScore !== null && Number.isFinite(s.greenScore);
}

/** Display score and grade from a raw weighted average (4.2: grade from the rounded, clamped score). */
function shown(raw: number): { score: number; grade: GreenGrade } {
  const score = clampScore(Math.round(raw));
  return { score, grade: greenGradeFromScore(score) };
}

export function scoreBasket(items: readonly BasketItem[]): BasketResult {
  const lines = items.map((item) => {
    const w = lineWeight(item);
    return { code: item.code, weightGrams: w.grams, weightEstimated: w.estimated, scored: isScored(item.snapshot) };
  });

  let W = 0;
  let S = 0;
  let scoredCount = 0;
  let estimated = false;
  let usedDefaultWeight = false;
  items.forEach((item, i) => {
    const line = lines[i]!;
    if (!line.scored) return;
    scoredCount += 1;
    W += line.weightGrams;
    S += (item.snapshot.greenScore as number) * line.weightGrams;
    if (item.snapshot.greenEstimated || line.weightEstimated) estimated = true;
    if (line.weightEstimated) usedDefaultWeight = true;
  });
  const rawScore = scoredCount > 0 && W > 0 ? S / W : null;
  const display = rawScore === null ? null : shown(rawScore);

  // CO2 (4.4) over every item with category CO2 data, scored or not.
  let co2Kg: number | null = null;
  let withCo2 = 0;
  let co2UsesDefaultWeight = false;
  let biggest: { code: string; co2Kg: number } | null = null;
  items.forEach((item, i) => {
    const c = item.snapshot.co2PerKg;
    if (c === null || !Number.isFinite(c) || c <= 0) return;
    const line = lines[i]!;
    const kg = (c * line.weightGrams) / 1000;
    co2Kg = (co2Kg ?? 0) + kg;
    withCo2 += 1;
    if (line.weightEstimated) co2UsesDefaultWeight = true;
    if (biggest === null || kg > biggest.co2Kg) biggest = { code: item.code, co2Kg: kg };
  });
  const total: number | null = co2Kg;
  const big = biggest as { code: string; co2Kg: number } | null;

  return {
    rawScore,
    score: display?.score ?? null,
    grade: display?.grade ?? null,
    coverage: { scored: scoredCount, total: items.length },
    lowCoverage: scoredCount > 0 && scoredCount / items.length < 0.5,
    estimated,
    usedDefaultWeight,
    co2Kg: total,
    co2Coverage: { withCo2, total: items.length },
    carKm: total === null ? null : total / KG_CO2E_PER_KM_PETROL_CAR,
    biggestImpact:
      big === null || total === null || total <= 0
        ? null
        : { code: big.code, co2Kg: big.co2Kg, share: (100 * big.co2Kg) / total },
    bestSwap: rawScore === null ? null : bestSwapFor(items, lines, W, rawScore),
    co2UsesDefaultWeight,
    lines,
  };
}

/** 4.6: the item whose stored top alternative raises the basket score most. */
function bestSwapFor(
  items: readonly BasketItem[],
  lines: BasketResult["lines"],
  W: number,
  raw: number,
): BasketResult["bestSwap"] {
  let best: { i: number; gain: number; altScore: number } | null = null;
  items.forEach((item, i) => {
    const alt = item.snapshot.topAlternative;
    if (!lines[i]!.scored || !alt || !Number.isFinite(alt.greenScore)) return;
    const gain = ((alt.greenScore - (item.snapshot.greenScore as number)) * lines[i]!.weightGrams) / W;
    if (
      best === null ||
      gain > best.gain ||
      (gain === best.gain && alt.greenScore > best.altScore)
    ) {
      best = { i, gain, altScore: alt.greenScore };
    }
  });
  const b = best as { i: number; gain: number; altScore: number } | null;
  if (b === null) return null;
  const rounded = Math.round(b.gain * 10) / 10;
  if (rounded < MIN_BASKET_SWAP_GAIN) return null;
  const item = items[b.i]!;
  const alt = item.snapshot.topAlternative!;
  const next = shown(raw + b.gain);
  return {
    code: item.code,
    alternativeCode: alt.code,
    newScore: next.score,
    newGrade: next.grade,
    gain: rounded,
    alternativeName: alt.name,
    alternativeGrade: alt.greenGrade,
    alternativeScore: alt.greenScore,
  };
}

/* ------------------------------------------------------------------ */
/* Snapshots and basket operations (immutable)                         */
/* ------------------------------------------------------------------ */

export type TopAlternative = BasketSnapshot["topAlternative"];

export function topAlternativeFrom(items: readonly Alternative[] | undefined | null): TopAlternative {
  const first = items?.[0];
  if (!first || first.green.score === null) return null;
  return { code: first.code, name: first.name, greenGrade: first.green.grade, greenScore: first.green.score };
}

/** ADR 003: copy what the basket needs from a full Product. */
export function snapshotFromProduct(product: Product, topAlternative: TopAlternative = null): BasketSnapshot {
  return {
    name: product.name,
    brand: product.brand,
    image: product.image,
    quantityGrams: product.quantityGrams,
    greenGrade: product.green.display.grade,
    greenScore: product.green.display.grade === null ? null : product.green.display.score,
    greenBasis: product.green.display.basis,
    greenEstimated: product.green.estimated,
    nutriGrade: product.nutri.grade,
    co2PerKg: product.green.baseline?.co2PerKg ?? null,
    topAlternative,
  };
}

export function clampUnits(units: number): number {
  return Math.min(MAX_UNITS, Math.max(MIN_UNITS, Math.round(units)));
}

export function isValidUnits(units: number): boolean {
  return Number.isInteger(units) && units >= MIN_UNITS && units <= MAX_UNITS;
}

export type AddResult = { items: BasketItem[]; status: "added" | "incremented" | "full" };

/** GC-07 criteria 1 and 2: new line with 1 unit, or one more unit on the existing line. */
export function addToBasket(
  items: readonly BasketItem[],
  code: string,
  snapshot: BasketSnapshot,
  now: Date = new Date(),
): AddResult {
  const idx = items.findIndex((i) => i.code === code);
  if (idx >= 0) {
    const next = items.slice();
    const cur = next[idx]!;
    next[idx] = { ...cur, units: clampUnits(cur.units + 1), snapshot, snapshotAt: now.toISOString() };
    return { items: next, status: "incremented" };
  }
  if (items.length >= BASKET_MAX_ITEMS) return { items: items.slice(), status: "full" };
  return { items: [...items, { code, units: 1, snapshotAt: now.toISOString(), snapshot }], status: "added" };
}

export function setUnits(items: readonly BasketItem[], code: string, units: number): BasketItem[] {
  if (!isValidUnits(units)) return items.slice();
  return items.map((i) => (i.code === code ? { ...i, units } : i));
}

export function removeFromBasket(items: readonly BasketItem[], code: string): BasketItem[] {
  return items.filter((i) => i.code !== code);
}

export function updateTopAlternative(
  items: readonly BasketItem[],
  code: string,
  topAlternative: TopAlternative,
): BasketItem[] {
  return items.map((i) => (i.code === code ? { ...i, snapshot: { ...i.snapshot, topAlternative } } : i));
}

/**
 * ux-flows 3.4: the new product takes the same position and units. If it is already in the basket,
 * the units are added to that line (capped at MAX_UNITS) and the old line is removed.
 */
export function swapInBasket(
  items: readonly BasketItem[],
  oldCode: string,
  newCode: string,
  snapshot: BasketSnapshot,
  now: Date = new Date(),
): { items: BasketItem[]; merged: boolean } {
  const oldIdx = items.findIndex((i) => i.code === oldCode);
  if (oldIdx < 0 || oldCode === newCode) return { items: items.slice(), merged: false };
  const units = items[oldIdx]!.units;
  const existingIdx = items.findIndex((i) => i.code === newCode);
  if (existingIdx >= 0) {
    const next = items
      .map((i) => (i.code === newCode ? { ...i, units: clampUnits(i.units + units), snapshot } : i))
      .filter((i) => i.code !== oldCode);
    return { items: next, merged: true };
  }
  const next = items.slice();
  next[oldIdx] = { code: newCode, units, snapshotAt: now.toISOString(), snapshot };
  return { items: next, merged: false };
}
