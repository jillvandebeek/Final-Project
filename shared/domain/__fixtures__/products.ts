/**
 * Test products in the internal model (owner: Kai). Values copied from docs/samples and the worked
 * examples in docs/specs/green-score-rules.md (2.11 Nutella, 2.12 Bio-Time, 2.13 Oxfam).
 * Used by unit tests in shared/domain and by the /api MSW handlers (tests/msw/api-handlers.ts).
 * Test data only: never imported by app code.
 */
import type { Alternative, BasketItem, BasketSnapshot, Product, ProductSummary } from "../../model";

const OFF = "https://world.openfoodfacts.org/product/";

type DeepPartial<T> = {
  [K in keyof T]?: NonNullable<T[K]> extends unknown[]
    ? T[K]
    : NonNullable<T[K]> extends object
      ? DeepPartial<NonNullable<T[K]>> | null
      : T[K];
};

/** Nutella 400 g, 3017624010701: basic + breakdown samples, plus product_quantity "400" (Sven 2.11 note). */
export function nutella(overrides: DeepPartial<Product> = {}): Product {
  const base: Product = {
    code: "3017624010701",
    name: "Nutella",
    brand: "Ferrero",
    quantityText: "400.0 g",
    quantityGrams: 400,
    image: "https://images.openfoodfacts.org/images/products/301/762/401/0701/front_en.100.200.jpg",
    categories: [
      "en:breakfasts",
      "en:spreads",
      "en:sweet-spreads",
      "fr:pates-a-tartiner",
      "en:hazelnut-spreads",
      "en:chocolate-spreads",
      "en:cocoa-and-hazelnuts-spreads",
      "de:Other",
    ],
    labels: ["en:no-gluten"],
    origins: [],
    green: {
      status: "known",
      display: { grade: "d", score: 35, basis: "be" },
      grade: "d",
      score: 35,
      countryScore: 35,
      countryGrade: "d",
      baseline: {
        score: 42,
        category: "Chocolate spread with hazelnuts",
        co2PerKg: 9.11,
        co2Stages: {
          agriculture: 8.05,
          processing: 0.261,
          packaging: 0.49,
          transportation: 0.295,
          distribution: 0.0209,
          consumption: 0,
        },
      },
      adjustments: { labels: 0, origins: -5, packaging: -2, threatenedSpecies: null },
      bonusLabels: [],
      threatenedIngredient: null,
      warnings: ["no_label", "origins_are_100_percent_unknown", "unscored_shape"],
      missing: ["labels", "origins", "packagings"],
      estimated: true,
    },
    nutri: { status: "known", grade: "e", score: 31 },
    nova: null,
    nutrientLevels: { fat: "high", "saturated-fat": "high", sugars: "high", salt: "low" },
    allergens: [],
    ingredientsAnalysis: [],
    packaging: [{ material: "en:glass", shape: "en:jar" }],
    dataFlags: [
      "en:nutrition-facts-completed",
      "en:environmental-score-computed",
      "en:nutriscore-missing-fiber",
      "en:nutriscore-2021-e-2023-e",
    ],
    offUrl: `${OFF}3017624010701`,
  };
  return merge(base, overrides);
}

/** Bio-Time 400 g, 5400141101607: v3.6 sample with the full ecoscore_data baseline from the sort fixture (2.12). */
export function bioTime(overrides: DeepPartial<Product> = {}): Product {
  const base: Product = {
    code: "5400141101607",
    name: "Pâte à tartiner aux noisettes",
    brand: "Bio-Time",
    quantityText: "400 g",
    quantityGrams: 400,
    image: "https://images.openfoodfacts.org/images/products/540/014/110/1607/front_fr.3.200.jpg",
    categories: ["en:breakfasts", "en:spreads", "en:cocoa-and-hazelnuts-spreads"],
    labels: ["en:fair-trade", "en:fairtrade-international", "en:organic", "en:eu-organic"],
    origins: [],
    green: {
      status: "known",
      display: { grade: "b", score: 61, basis: "be" },
      grade: "b",
      score: 61,
      countryScore: 61,
      countryGrade: "b",
      baseline: {
        score: 51,
        category: "Chocolate spread with hazelnuts",
        co2PerKg: 7.564940134,
        co2Stages: {
          agriculture: 6.8500101,
          processing: null,
          packaging: null,
          transportation: null,
          distribution: null,
          consumption: null,
        },
      },
      adjustments: { labels: 20, origins: 0, packaging: -10, threatenedSpecies: null },
      bonusLabels: ["en:eu-organic", "en:fairtrade-international"],
      threatenedIngredient: null,
      warnings: ["origins_are_100_percent_unknown", "unscored_shape", "ingredients_missing"],
      missing: ["ingredients", "origins", "packagings"],
      estimated: true,
    },
    nutri: { status: "unknown", grade: null, score: null },
    nova: null,
    nutrientLevels: {},
    allergens: [],
    ingredientsAnalysis: [],
    packaging: [{ material: "en:unknown", shape: "en:jar" }],
    dataFlags: [],
    offUrl: `${OFF}5400141101607`,
  };
  return merge(base, overrides);
}

/** A product without any Green-Score (P6) and an unknown Nutri-Score (P7b). */
export function unscored(overrides: DeepPartial<Product> = {}): Product {
  const base = nutella({});
  const p: Product = {
    ...base,
    code: "5400000000001",
    name: "Mystery biscuits",
    brand: "Test brand",
    quantityText: null,
    quantityGrams: null,
    image: null,
    green: {
      status: "unknown",
      display: { grade: null, score: null, basis: null },
      grade: null,
      score: null,
      countryScore: null,
      countryGrade: null,
      baseline: null,
      adjustments: { labels: null, origins: null, packaging: null, threatenedSpecies: null },
      bonusLabels: [],
      threatenedIngredient: null,
      warnings: [],
      missing: [],
      estimated: false,
    },
    nutri: { status: "unknown", grade: null, score: null },
    nutrientLevels: {},
    packaging: [],
    dataFlags: ["en:categories-to-be-completed", "en:nutrition-facts-to-be-completed"],
    offUrl: `${OFF}5400000000001`,
  };
  return merge(p, overrides);
}

export function summary(overrides: DeepPartial<ProductSummary> & { code: string }): ProductSummary {
  return merge<ProductSummary>(
    {
      code: overrides.code,
      name: "Product",
      brand: null,
      quantityText: null,
      quantityGrams: null,
      image: null,
      green: { status: "known", grade: "c", score: 50 },
      nutri: { status: "known", grade: "e" },
      labels: [],
      offUrl: `${OFF}${overrides.code}`,
    },
    overrides,
  );
}

/** Sven example D top alternatives for Nutella (world scores). */
export function nutellaAlternatives(): Alternative[] {
  return [
    {
      ...summary({
        code: "8052575090360",
        name: "Nocciolata original",
        brand: "Rigoni di Asiago",
        quantityText: "270 g",
        quantityGrams: 270,
        green: { status: "known", grade: "c", score: 55 },
        nutri: { status: "known", grade: "e" },
        labels: ["en:organic", "en:eu-organic"],
      }),
      scoreGain: 20,
      extraLabels: ["organic"],
      tier: 1,
      nutriComparison: "same",
    },
    {
      ...summary({
        code: "5400141101607",
        name: "Pâte à tartiner aux noisettes",
        brand: "Bio-Time",
        quantityText: "400 g",
        quantityGrams: 400,
        green: { status: "known", grade: "b", score: 61 },
        nutri: { status: "unknown", grade: null },
        labels: ["en:organic", "en:fairtrade-international"],
      }),
      scoreGain: 26,
      extraLabels: ["organic", "fair-trade"],
      tier: 2,
      nutriComparison: "unknown",
    },
    {
      ...summary({
        code: "5410018797420",
        name: "Kwatta fondant",
        brand: "Kwatta",
        green: { status: "known", grade: "d", score: 40 },
        nutri: { status: "known", grade: "e" },
      }),
      scoreGain: 5,
      extraLabels: [],
      tier: 1,
      nutriComparison: "same",
    },
  ];
}

export function snapshot(overrides: Partial<BasketSnapshot> = {}): BasketSnapshot {
  return {
    name: "Item",
    brand: null,
    image: null,
    quantityGrams: 400,
    greenGrade: "c",
    greenScore: 50,
    greenBasis: "be",
    greenEstimated: false,
    nutriGrade: null,
    co2PerKg: null,
    topAlternative: null,
    ...overrides,
  };
}

export function item(code: string, units: number, s: Partial<BasketSnapshot> = {}): BasketItem {
  return { code, units, snapshotAt: "2026-12-15T10:00:00.000Z", snapshot: snapshot(s) };
}

function merge<T>(base: T, over: unknown): T {
  if (over === null || typeof over !== "object" || Array.isArray(over)) return (over === undefined ? base : over) as T;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    if (v === undefined) continue;
    const b = out[k];
    out[k] =
      b !== null && typeof b === "object" && !Array.isArray(b) && v !== null && typeof v === "object" && !Array.isArray(v)
        ? merge(b, v)
        : v;
  }
  return out as T;
}
