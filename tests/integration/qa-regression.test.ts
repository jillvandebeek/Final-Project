/**
 * QA regression tests (owner: Quinn). Fills gaps found while mapping the backlog to tests:
 * every grade boundary (testing-web-apps skill), score clamping, barcode cleaning edge cases,
 * the fixture mode basket numbers the e2e suite relies on, and the proxy in fixture mode.
 */
import { describe, expect, it } from "vitest";
import { greenGradeFromScore } from "../../shared/domain/grade";
import { clampScore, scoreBasket, lineWeight, DEFAULT_ITEM_WEIGHT_GRAMS } from "../../shared/domain/basket";
import { cleanBarcode, isValidBarcode, normaliseQuery } from "../../shared/validation";
import { item } from "../../shared/domain/__fixtures__/products";
import { handleApiRequest } from "../../server/router";

describe("greenGradeFromScore at every threshold (doc 04, backlog section 5)", () => {
  it.each([
    [150, "a-plus"],
    [100, "a-plus"],
    [90, "a-plus"],
    [89, "a"],
    [75, "a"],
    [74, "b"],
    [60, "b"],
    [59, "c"],
    [45, "c"],
    [44, "d"],
    [30, "d"],
    [29, "e"],
    [15, "e"],
    [14, "f"],
    [0, "f"],
    [-20, "f"],
  ] as const)("%i -> %s", (score, grade) => {
    expect(greenGradeFromScore(score)).toBe(grade);
  });

  it("GC-03 c8: display clamps to 0..100", () => {
    expect(clampScore(107)).toBe(100);
    expect(clampScore(-3)).toBe(0);
    expect(clampScore(35)).toBe(35);
  });
});

describe("barcode input cleaning (GC-01)", () => {
  it.each([
    ["3017 6240 10701", "3017624010701", true],
    ["  3017624010701\t", "3017624010701", true],
    ["3017 6240 10701", "3017624010701", true], // non breaking spaces from copy and paste
    ["12345678", "12345678", true], // 8 digits, lower bound
    ["12345678901234", "12345678901234", true], // 14 digits, upper bound
    ["1234567", "1234567", false],
    ["123456789012345", "123456789012345", false],
    ["3017-6240-10701", "3017-6240-10701", false],
    ["３０１７６２４０１０７０１", "３０１７６２４０１０７０１", false], // full width digits are not ASCII digits
  ] as const)("%j -> %j valid=%s", (raw, cleaned, valid) => {
    expect(cleanBarcode(raw)).toBe(cleaned);
    expect(isValidBarcode(cleanBarcode(raw))).toBe(valid);
  });

  it("GC-10 c2: empty or one letter queries are rejected, inner spaces collapse", () => {
    expect(normaliseQuery("   ")).toBeNull();
    expect(normaliseQuery("a")).toBeNull();
    expect(normaliseQuery("  hazelnut    spread ")).toBe("hazelnut spread");
  });
});

describe("basket numbers used by the e2e suite (fixture mode)", () => {
  const nutellaFixture = { name: "Nutella", greenGrade: "d" as const, greenScore: 35, quantityGrams: null, co2PerKg: 9.11 };
  const biotime = { name: "Bio-Time", greenGrade: "b" as const, greenScore: 61, quantityGrams: 400, co2PerKg: 7.564940134 };

  it("Nutella without product_quantity uses the 500 g default and is flagged", () => {
    expect(lineWeight(item("3017624010701", 1, nutellaFixture))).toEqual({ grams: DEFAULT_ITEM_WEIGHT_GRAMS, estimated: true });
  });

  it("Nutella (500 g default) + Bio-Time 400 g: 47 C, estimate, about 7.6 kg CO2e and 40 km", () => {
    const r = scoreBasket([item("3017624010701", 1, nutellaFixture), item("5400141101607", 1, biotime)]);
    expect(r.score).toBe(47);
    expect(r.grade).toBe("c");
    expect(r.estimated).toBe(true);
    expect(r.coverage).toEqual({ scored: 2, total: 2 });
    expect(r.co2Kg!.toFixed(1)).toBe("7.6");
    expect(Math.round(r.carKm!)).toBe(40);
    expect(r.co2UsesDefaultWeight).toBe(true);
  });

  it("Nutella x2 (default) + Bio-Time: 42 D", () => {
    const r = scoreBasket([item("3017624010701", 2, nutellaFixture), item("5400141101607", 1, biotime)]);
    expect(r.score).toBe(42);
    expect(r.grade).toBe("d");
  });

  it("half rounds up before the grade: 44.5 -> 45 C", () => {
    const r = scoreBasket([
      item("00000001", 1, { greenGrade: "d", greenScore: 44, quantityGrams: 100, co2PerKg: null }),
      item("00000002", 1, { greenGrade: "c", greenScore: 45, quantityGrams: 100, co2PerKg: null }),
    ]);
    expect(r.score).toBe(45);
    expect(r.grade).toBe("c");
  });

  it("duplicate barcodes are not a scoring problem: units multiply the weight", () => {
    const r = scoreBasket([item("3017624010701", 3, { ...nutellaFixture, quantityGrams: 400 })]);
    expect(r.lines[0]!.weightGrams).toBe(1200);
    expect(r.score).toBe(35);
  });
});

describe("proxy in OFF_MODE=fixtures (what the e2e suite runs against)", () => {
  const call = async (path: string) => {
    const prev = process.env.OFF_MODE;
    process.env.OFF_MODE = "fixtures";
    try {
      const res = await handleApiRequest(new Request(`http://localhost${path}`));
      return { status: res.status, body: (await res.json()) as Record<string, unknown> };
    } finally {
      if (prev === undefined) delete process.env.OFF_MODE;
      else process.env.OFF_MODE = prev;
    }
  };

  it("0000000000017 is 404 not_found", async () => {
    const r = await call("/api/product/0000000000017");
    expect(r.status).toBe(404);
    expect(r.body.error).toBe("not_found");
  });

  it("Nutella alternatives are all at least 5 points above 35 (world basis)", async () => {
    const r = await call("/api/alternatives/3017624010701");
    expect(r.status).toBe(200);
    const items = r.body.items as { green: { score: number } }[];
    expect(items.length).toBeGreaterThanOrEqual(3);
    for (const it of items) expect(it.green.score).toBeGreaterThanOrEqual(40);
  });
});
