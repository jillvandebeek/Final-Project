/** Unit tests for shared/domain/alternatives.ts (kept in server/ because they use the mapper on fixtures).
 *  Rules: (green-score-rules 3.9, nutrition-rules 4, nudge-review P11). */
import { describe, expect, it } from "vitest";
import categorySearch from "../../docs/samples/search-v2-category-and-country.json";
import sortSearch from "../../docs/samples/search-v2-sort-by-environmental-score.json";
import nutellaBasic from "../../docs/samples/product-v3.6-nutella-basic.json";
import type { NutriGrade, ProductSummary, ScoreStatus } from "../../shared/model";
import { mapSearch } from "./map";
import {
  compareNutri,
  extraLabelGroups,
  isAmongHighest,
  pickCategory,
  pickParentCategory,
  rankAlternatives,
  type AlternativeCandidate,
  type AlternativeOriginal,
} from "../../shared/domain/alternatives";

const nutella: AlternativeOriginal = {
  code: "3017624010701",
  name: "Nutella",
  brand: "Ferrero",
  greenScore: 35,
  labels: ["en:no-gluten"],
  nutri: { status: "known", grade: "e" },
};

function summary(code: string, score: number | null, opts: Partial<{ grade: string | null; nutri: NutriGrade | null; nutriStatus: ScoreStatus; name: string; brand: string | null; labels: string[] }> = {}): ProductSummary {
  const grade = opts.grade === undefined ? "c" : opts.grade;
  return {
    code,
    name: opts.name ?? `Product ${code}`,
    brand: opts.brand ?? null,
    quantityText: null,
    quantityGrams: null,
    image: null,
    green: { status: grade ? "known" : "unknown", grade: grade as ProductSummary["green"]["grade"], score },
    nutri: { status: opts.nutriStatus ?? (opts.nutri ? "known" : "unknown"), grade: opts.nutri ?? null },
    labels: opts.labels ?? [],
    offUrl: `https://world.openfoodfacts.org/product/${code}`,
  };
}
const tier = (t: 1 | 2 | 3, items: ProductSummary[]): AlternativeCandidate[] => items.map((s) => ({ summary: s, tier: t }));

describe("pickCategory", () => {
  it("GS-A1: Nutella gives en:cocoa-and-hazelnuts-spreads", () => {
    expect(pickCategory(nutellaBasic.product.categories_tags)).toBe("en:cocoa-and-hazelnuts-spreads");
  });
  it("GS-A2: only denylisted and non en: tags give null", () => {
    expect(pickCategory(["en:breakfasts", "fr:pates-a-tartiner", "de:Other"])).toBeNull();
  });
  it("skips tags that are not safe as a URL filter value", () => {
    expect(pickCategory(["en:spreads", "en:pâtes"])).toBe("en:spreads");
  });
  it("parent: first en: parent outside the denylist (live L2 and doc 03 taxonomy)", () => {
    expect(pickParentCategory(["en:chocolate-spreads", "en:hazelnut-spreads"])).toBe("en:chocolate-spreads");
    expect(pickParentCategory(["fr:pates-a-tartiner", "en:sweet-spreads"])).toBe("en:sweet-spreads");
    expect(pickParentCategory(["en:snacks"])).toBeNull();
  });
});

describe("rankAlternatives", () => {
  it("GS-A3: example D gives 55, 42, 40 with summaries data", () => {
    const items = rankAlternatives(nutella, tier(1, mapSearch(categorySearch).items), 5);
    expect(items.map((i) => i.code)).toEqual(["8052575090360", "8052575090384", "5410018797420"]);
    expect(items.map((i) => i.scoreGain)).toEqual([20, 7, 5]);
    expect(items[0]?.extraLabels).toEqual(["organic"]);
    expect(items[2]?.extraLabels).toEqual([]);
    expect(items.every((i) => i.nutriComparison === "same" && i.tier === 1)).toBe(true);
  });

  it("GS-A4: example E world basis, dedupe removes 6347402617066", () => {
    const items = rankAlternatives(nutella, tier(1, mapSearch(sortSearch).items), 5);
    expect(items.map((i) => i.code)).toEqual([
      "6347401935888",
      "5400141101607",
      "5411146223867",
      "5419980032621",
      "8001505002799",
    ]);
  });

  it("GS-A6 to A8: unknown grade, same code and gain below 5 are excluded; gain 5 is kept", () => {
    const items = rankAlternatives(
      nutella,
      tier(1, [summary("1", 70, { grade: null }), summary(nutella.code, 70), summary("2", 39), summary("3", 40)]),
      5,
    );
    expect(items.map((i) => i.code)).toEqual(["3"]);
  });

  it("excludes the same name and brand under another barcode, and nameless products", () => {
    const items = rankAlternatives(
      nutella,
      tier(1, [summary("4", 60, { name: "NUTELLA!", brand: "ferrero" }), summary("5", 60, { name: "" })]),
      5,
    );
    expect(items).toEqual([]);
  });

  it("GS-A9 and A10: guardrail excludes two grades lower, keeps one grade lower", () => {
    const p = { ...nutella, nutri: { status: "known" as const, grade: "c" as const } };
    const items = rankAlternatives(p, tier(1, [summary("6", 55, { nutri: "e" }), summary("7", 50, { nutri: "d" })]), 5);
    expect(items.map((i) => [i.code, i.nutriComparison])).toEqual([["7", "one_lower"]]);
  });

  it("GS-A11 and A12: unknown Nutri-Score is kept and flagged, and sorts after a graded tie", () => {
    const items = rankAlternatives(nutella, tier(1, [summary("9", 55), summary("8", 55, { nutri: "b" })]), 5);
    expect(items.map((i) => [i.code, i.nutriComparison])).toEqual([
      ["8", "better"],
      ["9", "unknown"],
    ]);
  });

  it("GS-A13: tier 1 items stay first, duplicates keep their lowest tier", () => {
    const items = rankAlternatives(
      nutella,
      [...tier(1, [summary("10", 45)]), ...tier(2, [summary("11", 90), summary("10", 45)])],
      5,
    );
    expect(items.map((i) => [i.code, i.tier])).toEqual([
      ["10", 1],
      ["11", 2],
    ]);
  });

  it("GS-A15: original without score gives nothing", () => {
    expect(rankAlternatives({ ...nutella, greenScore: null }, tier(1, [summary("12", 90)]), 5)).toEqual([]);
  });

  it("takes at most the limit", () => {
    const many = Array.from({ length: 8 }, (_, i) => summary(String(100 + i), 50 + i));
    expect(rankAlternatives(nutella, tier(1, many), 5)).toHaveLength(5);
  });
});

describe("compareNutri", () => {
  it("covers G1 to G7", () => {
    const g = (grade: NutriGrade) => ({ status: "known" as const, grade });
    expect(compareNutri(g("a"), g("c"))).toBeNull();
    expect(compareNutri(g("a"), g("b"))).toBe("one_lower");
    expect(compareNutri(g("b"), g("b"))).toBe("same");
    expect(compareNutri(g("c"), g("a"))).toBe("better");
    expect(compareNutri(g("c"), { status: "unknown", grade: null })).toBe("unknown");
    expect(compareNutri(g("c"), { status: "not-applicable", grade: null })).toBe("not_applicable");
    expect(compareNutri({ status: "unknown", grade: null }, g("e"))).toBe("no_comparison");
  });
});

describe("extraLabelGroups", () => {
  it("reports groups the original lacks, once per group", () => {
    expect(extraLabelGroups([], ["en:organic", "en:eu-organic", "en:fairtrade-international"])).toEqual(["organic", "fair-trade"]);
    expect(extraLabelGroups(["fr:ab-agriculture-biologique"], ["en:organic", "en:rainforest-alliance"])).toEqual([]);
  });
});

describe("isAmongHighest (P11)", () => {
  const top = { ...nutella, greenScore: 70 };
  it("true with 3 other scored products and none higher", () => {
    expect(isAmongHighest(top, tier(1, [summary("1", 70), summary("2", 50), summary("3", 69)]))).toBe(true);
  });
  it("false with only 2 others, or when one scores higher (even by less than 5)", () => {
    expect(isAmongHighest(top, tier(1, [summary("1", 60), summary("2", 50)]))).toBe(false);
    expect(isAmongHighest(top, tier(1, [summary("1", 72), summary("2", 50), summary("3", 40)]))).toBe(false);
  });
  it("ignores unscored products, the product itself and duplicates when counting", () => {
    expect(
      isAmongHighest(top, tier(1, [summary("1", null, { grade: null }), summary(top.code, 70), summary("2", 50, { name: "X" }), summary("3", 40, { name: "X" }), summary("4", 30)])),
    ).toBe(false);
  });
});
