import { describe, expect, it, vi } from "vitest";
import { buildExplanation, co2Fact, type ExplanationPart, type TotalPart } from "./explanation";
import { bioTime, nutella, unscored } from "./__fixtures__/products";

function part<K extends ExplanationPart["kind"]>(parts: ExplanationPart[], kind: K) {
  return parts.find((p) => p.kind === kind) as Extract<ExplanationPart, { kind: K }> | undefined;
}

describe("buildExplanation, worked example A (Nutella, green-score-rules 2.11)", () => {
  const e = buildExplanation(nutella());

  it("GS-E1: parts and markers in order", () => {
    expect(e.hasScore).toBe(true);
    expect(e.parts.map((p) => p.kind)).toEqual([
      "baseline",
      "co2Stage",
      "labels",
      "origins",
      "packaging",
      "threatenedSpecies",
      "total",
      "co2",
    ]);
    expect(part(e.parts, "baseline")).toEqual({
      kind: "baseline",
      marker: "negative",
      data: { score: 42, grade: "d", category: "Chocolate spread with hazelnuts" },
    });
    expect(part(e.parts, "co2Stage")).toEqual({ kind: "co2Stage", stage: "agriculture", share: 88 });
    expect(part(e.parts, "labels")).toMatchObject({ marker: "neutral", points: 0, missingData: true });
    expect(part(e.parts, "origins")).toMatchObject({ marker: "unknown", points: -5, unknownOrigin: true });
    expect(part(e.parts, "packaging")).toMatchObject({
      marker: "positive",
      points: -2,
      incomplete: true,
      materials: [{ material: "en:glass", shape: "en:jar" }],
      unknownMaterialShapes: [],
    });
    expect(part(e.parts, "threatenedSpecies")).toMatchObject({ marker: "neutral" });
  });

  it("GS-E1: equation 42 + 0 - 5 - 2 + 0 = 35, grade D", () => {
    expect(part(e.parts, "total")).toEqual<TotalPart>({
      kind: "total",
      score: 35,
      grade: "d",
      equation: { baseline: 42, labels: 0, origins: -5, packaging: -2, species: 0, cap: null },
    });
  });

  it("GS-E2: CO2 for the 400 g jar is about 3.6 kg and about 19 km", () => {
    const co2 = part(e.parts, "co2")!.data!;
    expect(co2.perPackKg).toBeCloseTo(3.644, 3);
    expect(Math.round(co2.carKm!)).toBe(19);
  });

  it("estimate with missing labels, origins and packaging", () => {
    expect(e.estimated).toBe(true);
    expect(e.missing).toEqual(["labels", "origins", "packagings"]);
  });

  it("GS-E3: without product_quantity only CO2 per kg", () => {
    const co2 = part(buildExplanation(nutella({ quantityGrams: null })).parts, "co2")!.data!;
    expect(co2.perKg).toBe(9.11);
    expect(co2.perPackKg).toBeNull();
    expect(co2.carKm).toBeNull();
  });
});

describe("buildExplanation, worked example B (Bio-Time, 2.12)", () => {
  it("GS-E4: full data gives 51 + 20 + 0 - 10 + 0 = 61, B", () => {
    const e = buildExplanation(bioTime());
    expect(part(e.parts, "baseline")).toMatchObject({ marker: "neutral", data: { score: 51, grade: "c" } });
    expect(part(e.parts, "co2Stage")).toMatchObject({ stage: "agriculture", share: 91 });
    expect(part(e.parts, "labels")).toMatchObject({
      marker: "positive",
      points: 20,
      labels: ["en:eu-organic", "en:fairtrade-international"],
    });
    expect(part(e.parts, "origins")).toMatchObject({ marker: "unknown", points: 0 });
    expect(part(e.parts, "packaging")).toMatchObject({
      marker: "negative",
      points: -10,
      incomplete: true,
      unknownMaterialShapes: ["en:jar"],
    });
    expect(part(e.parts, "threatenedSpecies")).toMatchObject({ marker: "unknown" });
    expect(part(e.parts, "total")!.equation).toEqual({
      baseline: 51,
      labels: 20,
      origins: 0,
      packaging: -10,
      species: 0,
      cap: null,
    });
    const co2 = part(e.parts, "co2")!.data!;
    expect(co2.perPackKg!.toFixed(1)).toBe("3.0");
    expect(Math.round(co2.carKm!)).toBe(16);
  });

  it("GS-E5: v3.6 sample only (no baseline score, no stages): baseline row without data, no equation", () => {
    const p = bioTime();
    p.green.baseline = {
      score: null,
      category: null,
      co2PerKg: 7.564940134,
      co2Stages: { agriculture: null, processing: null, packaging: null, transportation: null, distribution: null, consumption: null },
    };
    const e = buildExplanation(p);
    expect(part(e.parts, "baseline")).toEqual({ kind: "baseline", marker: "unknown", data: null });
    expect(part(e.parts, "co2Stage")).toBeUndefined();
    expect(part(e.parts, "total")).toMatchObject({ score: 61, grade: "b", equation: null });
    expect(Math.round(part(e.parts, "co2")!.data!.carKm!)).toBe(16);
  });
});

describe("buildExplanation, other cases", () => {
  it("GS-E6: Oxfam, palm oil negative and origins positive, be equation 53", () => {
    const p = nutella({
      green: {
        display: { grade: "c", score: 53, basis: "be" },
        adjustments: { labels: 20, origins: 3, packaging: -2, threatenedSpecies: -10 },
        bonusLabels: ["fr:ab-agriculture-biologique", "en:eu-organic", "en:fairtrade-international"],
        threatenedIngredient: "en:palm-oil",
        warnings: [],
        missing: [],
        estimated: false,
      },
    });
    const e = buildExplanation(p);
    expect(part(e.parts, "origins")).toMatchObject({ marker: "positive", points: 3 });
    expect(part(e.parts, "threatenedSpecies")).toMatchObject({ marker: "negative", points: -10, ingredient: "en:palm-oil" });
    expect(part(e.parts, "total")!.equation).toMatchObject({ baseline: 42, species: -10, cap: null });
    expect(e.estimated).toBe(false);
  });

  it("GS-E8: packaging_data_missing gives the unknown marker", () => {
    const p = nutella({ green: { adjustments: { packaging: -15 }, warnings: ["packaging_data_missing"] } });
    expect(part(buildExplanation(p).parts, "packaging")).toMatchObject({ marker: "unknown", points: -15, incomplete: true });
  });

  it("packaging -6 to -9 is neutral (Sven decision)", () => {
    const p = nutella({ green: { adjustments: { packaging: -6 }, warnings: [] } });
    expect(part(buildExplanation(p).parts, "packaging")).toMatchObject({ marker: "neutral", incomplete: false });
  });

  it("GS-E9: bonus cap line when positive bonuses exceed 25", () => {
    const p = nutella({
      green: {
        display: { grade: "a", score: 75, basis: "be" },
        baseline: { score: 50 },
        adjustments: { labels: 20, origins: 10, packaging: 0, threatenedSpecies: null },
        warnings: [],
      },
    });
    expect(part(buildExplanation(p).parts, "total")!.equation).toEqual({
      baseline: 50,
      labels: 20,
      origins: 10,
      packaging: 0,
      species: 0,
      cap: -5,
    });
  });

  it("GS-E10: no equation when the parts do not add up", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const p = nutella({ green: { display: { score: 38 } } });
    expect(part(buildExplanation(p).parts, "total")!.equation).toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("missing agribalyse: baseline and CO2 rows without data (orchestrator decision)", () => {
    const p = nutella();
    p.green.baseline = null;
    const e = buildExplanation(p);
    expect(part(e.parts, "baseline")!.data).toBeNull();
    expect(part(e.parts, "co2")!.data).toBeNull();
    expect(part(e.parts, "total")!.equation).toBeNull();
  });

  it("GS-E11 and GS-E12: small CO2 values", () => {
    const a = co2Fact(0.8, 250)!;
    expect(a.perPackKg).toBeCloseTo(0.2, 5);
    expect(Math.round(a.carKm!)).toBe(1);
    const b = co2Fact(0.5, 100)!;
    expect(b.perPackKg).toBeCloseTo(0.05, 5);
    expect(b.carKm!).toBeLessThan(1);
  });

  it("no grade: no parts, reasons from states_tags (max 3, in order)", () => {
    const e = buildExplanation(unscored());
    expect(e.hasScore).toBe(false);
    expect(e.parts).toEqual([]);
    expect(e.reasons).toEqual(["categoriesToBeCompleted"]);
    const many = unscored({
      dataFlags: [
        "en:packaging-to-be-completed",
        "en:origins-to-be-completed",
        "en:labels-to-be-completed",
        "en:categories-completed",
      ],
    });
    expect(buildExplanation(many).reasons).toEqual(["categoriesCompleted", "labelsToBeCompleted", "originsToBeCompleted"]);
    expect(buildExplanation(unscored({ dataFlags: [] })).reasons).toEqual(["fallback"]);
  });
});
