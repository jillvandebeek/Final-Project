import { describe, expect, it } from "vitest";
import {
  addToBasket,
  BASKET_MAX_ITEMS,
  removeFromBasket,
  scoreBasket,
  setUnits,
  snapshotFromProduct,
  swapInBasket,
  topAlternativeFrom,
} from "./basket";
import { item, nutella, nutellaAlternatives, snapshot } from "./__fixtures__/products";

const NUTELLA = { name: "Nutella", greenGrade: "d" as const, greenScore: 35, quantityGrams: 400, co2PerKg: 9.11 };
const BIOTIME = { name: "Bio-Time", greenGrade: "b" as const, greenScore: 61, quantityGrams: 400, co2PerKg: 7.564940134 };

describe("scoreBasket, worked example F (green-score-rules 4.7)", () => {
  const items = [
    item("3017624010701", 1, {
      ...NUTELLA,
      topAlternative: { code: "8052575090360", name: "Nocciolata original", greenGrade: "c", greenScore: 55 },
    }),
    item("5400141101607", 2, BIOTIME),
    item("5400000000001", 1, { name: "Unknown", greenGrade: null, greenScore: null, quantityGrams: null, co2PerKg: null }),
  ];
  const r = scoreBasket(items);

  it("GS-B1: 52, C, coverage 2 of 3", () => {
    expect(r.rawScore).toBeCloseTo(52.333, 3);
    expect(r.score).toBe(52);
    expect(r.grade).toBe("c");
    expect(r.coverage).toEqual({ scored: 2, total: 3 });
    expect(r.lowCoverage).toBe(false);
    expect(r.usedDefaultWeight).toBe(false);
  });

  it("GS-B1: CO2 about 9.7 kg and 51 km, biggest impact Bio-Time 62%", () => {
    expect(r.co2Kg!.toFixed(1)).toBe("9.7");
    expect(Math.round(r.carKm!)).toBe(51);
    expect(r.co2Coverage).toEqual({ withCo2: 2, total: 3 });
    expect(r.co2UsesDefaultWeight).toBe(false);
    expect(r.biggestImpact!.code).toBe("5400141101607");
    expect(r.biggestImpact!.co2Kg).toBeCloseTo(6.05, 2);
    expect(Math.round(r.biggestImpact!.share)).toBe(62);
  });

  it("GS-B1: best swap Nutella to Nocciolata original, about 59 C", () => {
    expect(r.bestSwap).toMatchObject({
      code: "3017624010701",
      alternativeCode: "8052575090360",
      newScore: 59,
      newGrade: "c",
      gain: 6.7,
    });
  });
});

describe("scoreBasket, worked example G (4.8)", () => {
  it("GS-B2: default weight, 43 D, 8.2 kg, 43 km, biggest Nutella 56%", () => {
    const r = scoreBasket([
      item("5400164164009", 1, { greenGrade: "c", greenScore: 53, quantityGrams: 400, co2PerKg: 9.11 }),
      item("3017624010701", 1, { greenGrade: "d", greenScore: 35, quantityGrams: null, co2PerKg: 9.11 }),
    ]);
    expect(r.score).toBe(43);
    expect(r.grade).toBe("d");
    expect(r.usedDefaultWeight).toBe(true);
    expect(r.estimated).toBe(true);
    expect(r.co2Kg!.toFixed(1)).toBe("8.2");
    expect(r.co2UsesDefaultWeight).toBe(true);
    expect(Math.round(r.carKm!)).toBe(43);
    expect(r.biggestImpact!.code).toBe("3017624010701");
    expect(Math.round(r.biggestImpact!.share)).toBe(56);
  });
});

describe("scoreBasket, backlog GC-08 and edge cases", () => {
  it("GC-08 c2: Nutella x1 and Bio-Time x1 give 48 C", () => {
    const r = scoreBasket([item("a", 1, NUTELLA), item("b", 1, BIOTIME)]);
    expect(r.score).toBe(48);
    expect(r.grade).toBe("c");
  });

  it("GC-08 c3: default weight for the second item, 48 C and flagged", () => {
    const r = scoreBasket([item("a", 2, NUTELLA), item("b", 1, { greenGrade: "b", greenScore: 70, quantityGrams: null })]);
    expect(r.rawScore).toBeCloseTo(48.46, 2);
    expect(r.score).toBe(48);
    expect(r.lines[1]).toMatchObject({ weightGrams: 500, weightEstimated: true });
    expect(r.estimated).toBe(true);
  });

  it("GS-B3: empty basket", () => {
    const r = scoreBasket([]);
    expect(r).toMatchObject({ rawScore: null, score: null, grade: null, co2Kg: null, carKm: null, bestSwap: null });
    expect(r.coverage).toEqual({ scored: 0, total: 0 });
  });

  it("GS-B4: only unscored items", () => {
    const r = scoreBasket([item("a", 1, { greenGrade: null, greenScore: null }), item("b", 1, { greenGrade: null, greenScore: null })]);
    expect(r.score).toBeNull();
    expect(r.coverage).toEqual({ scored: 0, total: 2 });
    expect(r.lowCoverage).toBe(false);
  });

  it("GS-B5: raw 104 is shown as 100, A+", () => {
    const r = scoreBasket([item("a", 1, { greenGrade: "a-plus", greenScore: 104 })]);
    expect(r.rawScore).toBe(104);
    expect(r.score).toBe(100);
    expect(r.grade).toBe("a-plus");
  });

  it("GS-B6 and GS-B7: rounding before the grade", () => {
    expect(scoreBasket([item("a", 1, { greenScore: 44 }), item("b", 1, { greenScore: 45 })])).toMatchObject({
      score: 45,
      grade: "c",
    });
    const r = scoreBasket([item("a", 51, { greenScore: 44, quantityGrams: 1 }), item("b", 49, { greenScore: 45, quantityGrams: 1 })]);
    expect(r.rawScore).toBeCloseTo(44.49, 2);
    expect(r).toMatchObject({ score: 44, grade: "d" });
  });

  it("GS-B8: invalid quantity uses 500 g per unit", () => {
    const r = scoreBasket([item("a", 3, { quantityGrams: 0 })]);
    expect(r.lines[0]).toMatchObject({ weightGrams: 1500, weightEstimated: true });
  });

  it("GS-B9: low coverage below one half", () => {
    const r = scoreBasket([item("a", 1), item("b", 1, { greenGrade: null, greenScore: null }), item("c", 1, { greenGrade: null, greenScore: null })]);
    expect(r.coverage).toEqual({ scored: 1, total: 3 });
    expect(r.lowCoverage).toBe(true);
  });

  it("GS-B10: 0.6 kg CO2, about 3 km", () => {
    const r = scoreBasket([item("a", 1, { quantityGrams: 600, co2PerKg: 1 })]);
    expect(r.co2Kg).toBeCloseTo(0.6, 5);
    expect(Math.round(r.carKm!)).toBe(3);
  });

  it("GS-B11: a best swap gain that rounds below 1.0 is not shown", () => {
    // gain = (alt - score) * w / W = (59.4 - 50) * 100 / 1000 = 0.94
    const r = scoreBasket([
      item("a", 1, { greenScore: 50, quantityGrams: 100, topAlternative: { code: "x", name: "X", greenGrade: "c", greenScore: 59.4 } }),
      item("b", 1, { greenScore: 50, quantityGrams: 900 }),
    ]);
    expect(r.bestSwap).toBeNull();
  });

  it("GS-B12: 3 units of 250 g weigh 750 g", () => {
    expect(scoreBasket([item("a", 3, { quantityGrams: 250 })]).lines[0]!.weightGrams).toBe(750);
  });

  it("unscored items are never swap candidates", () => {
    const r = scoreBasket([
      item("a", 1),
      item("b", 1, { greenGrade: null, greenScore: null, topAlternative: { code: "x", name: "X", greenGrade: "a", greenScore: 90 } }),
    ]);
    expect(r.bestSwap).toBeNull();
  });
});

describe("basket operations", () => {
  it("snapshot copies the displayed Green-Score, CO2 and the top alternative", () => {
    const s = snapshotFromProduct(nutella(), topAlternativeFrom(nutellaAlternatives()));
    expect(s).toMatchObject({
      name: "Nutella",
      greenGrade: "d",
      greenScore: 35,
      greenBasis: "be",
      greenEstimated: true,
      nutriGrade: "e",
      co2PerKg: 9.11,
      quantityGrams: 400,
      topAlternative: { code: "8052575090360", greenScore: 55 },
    });
  });

  it("GC-07 c1 and c2: add, then add again increments", () => {
    const a = addToBasket([], "1", snapshot());
    expect(a.status).toBe("added");
    expect(a.items[0]!.units).toBe(1);
    const b = addToBasket(a.items, "1", snapshot());
    expect(b.status).toBe("incremented");
    expect(b.items).toHaveLength(1);
    expect(b.items[0]!.units).toBe(2);
  });

  it("refuses a new line when the basket is full", () => {
    const full = Array.from({ length: BASKET_MAX_ITEMS }, (_, i) => item(String(i), 1));
    expect(addToBasket(full, "new", snapshot()).status).toBe("full");
  });

  it("GC-07 c3: only whole numbers 1 to 99", () => {
    const items = [item("1", 2)];
    expect(setUnits(items, "1", 5)[0]!.units).toBe(5);
    expect(setUnits(items, "1", 0)[0]!.units).toBe(2);
    expect(setUnits(items, "1", 100)[0]!.units).toBe(2);
    expect(setUnits(items, "1", 2.5)[0]!.units).toBe(2);
  });

  it("remove", () => {
    expect(removeFromBasket([item("1", 1), item("2", 1)], "1").map((i) => i.code)).toEqual(["2"]);
  });

  it("swap keeps position and units", () => {
    const r = swapInBasket([item("1", 1), item("2", 3), item("3", 1)], "2", "9", snapshot({ name: "New" }));
    expect(r.merged).toBe(false);
    expect(r.items.map((i) => [i.code, i.units])).toEqual([
      ["1", 1],
      ["9", 3],
      ["3", 1],
    ]);
  });

  it("swap into a product already in the basket merges the units", () => {
    const r = swapInBasket([item("1", 2), item("2", 3)], "2", "1", snapshot());
    expect(r.merged).toBe(true);
    expect(r.items.map((i) => [i.code, i.units])).toEqual([["1", 5]]);
  });
});
