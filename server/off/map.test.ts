/** Mapper tests against docs/samples (green-score-rules 1.8, architecture section 6). */
import { describe, expect, it } from "vitest";
import biotime from "../../docs/samples/product-v3.6-biotime-organic-spread.json";
import nutellaV2 from "../../docs/samples/product-v2-nutella-basic.json";
import legacySearch from "../../docs/samples/search-legacy-full-text.json";
import taxonomy from "../../docs/samples/taxonomy-v2-entry.json";
import { fixtureProducts } from "./fixtures";
import { mapProduct, mapSearch, mapSummary, mapTaxonomyParents, quantityGrams, safeImage } from "./map";

describe("mapProduct", () => {
  it("GS-R1 and worked example A: Nutella (merged v3.6 samples)", () => {
    const p = mapProduct(fixtureProducts["3017624010701"], "3017624010701");
    expect(p.code).toBe("3017624010701");
    expect(p.name).toBe("Nutella");
    expect(p.brand).toBe("Ferrero");
    expect(p.quantityText).toBe("400.0 g");
    expect(p.quantityGrams).toBeNull(); // the Nutella samples have no product_quantity
    expect(p.green.display).toEqual({ grade: "d", score: 35, basis: "be" });
    expect(p.green).toMatchObject({ status: "known", grade: "d", score: 35, countryGrade: "d", countryScore: 35, estimated: true });
    expect(p.green.baseline).toEqual({
      score: 42,
      category: "Chocolate spread with hazelnuts",
      co2PerKg: 9.11,
      co2Stages: { agriculture: 8.05, processing: 0.261, packaging: 0.49, transportation: 0.295, distribution: 0.0209, consumption: 0 },
    });
    expect(p.green.adjustments).toEqual({ labels: 0, origins: -5, packaging: -2, threatenedSpecies: null });
    expect(p.green.warnings).toEqual(["no_label", "origins_are_100_percent_unknown", "unscored_shape"]);
    expect(p.green.missing).toEqual(["labels", "origins", "packagings"]);
    expect(p.green.bonusLabels).toEqual([]);
    expect(p.packaging).toEqual([{ material: "en:glass", shape: "en:jar" }]);
    expect(p.nutri).toEqual({ status: "known", grade: "e", score: 31 });
    expect(p.dataFlags).toContain("en:categories-completed");
    expect(p.dataFlags).toContain("en:nutriscore-missing-fiber");
    expect(p.dataFlags).not.toContain("en:to-be-completed".replace("en:to", "en:photos-to")); // only *-completed / *-to-be-completed
    expect(p.dataFlags).not.toContain("en:forest-footprint-computed");
    expect(p.offUrl).toBe("https://world.openfoodfacts.org/product/3017624010701");
    expect(JSON.stringify(p)).not.toMatch(/environmental_score|ecoscore|_note/);
  });

  it("GS-R11 and example B: Bio-Time", () => {
    const p = mapProduct(biotime, "5400141101607");
    expect(p.green.display).toEqual({ grade: "b", score: 61, basis: "world" });
    expect(p.green.estimated).toBe(true);
    expect(p.green.adjustments).toEqual({ labels: 20, origins: 0, packaging: -10, threatenedSpecies: null });
    expect(p.green.bonusLabels).toEqual(["en:eu-organic", "en:fairtrade-international"]);
    expect(p.green.warnings).toContain("ingredients_missing");
    expect(p.green.baseline?.score).toBeNull();
    expect(p.green.baseline?.co2PerKg).toBeCloseTo(7.564940134);
    expect(p.green.baseline?.co2Stages.agriculture).toBeNull();
    expect(p.packaging).toEqual([{ material: "en:unknown", shape: "en:jar" }]);
    expect(p.quantityGrams).toBe(400);
    expect(p.nutri).toEqual({ status: "unknown", grade: null, score: null });
    expect(p.nutrientLevels).toEqual({});
  });

  it("GS-R2: v2 names only (ecoscore_*) are read too", () => {
    const p = mapProduct(nutellaV2, "3017624010701");
    expect(p.green.display).toEqual({ grade: "d", score: 35, basis: "world" });
    expect(p.green.baseline).toBeNull();
  });

  it("live L5: prefers scores.world over the cc=be top level score; a-plus accepted (live L3, L4)", () => {
    const p = mapProduct(
      {
        product: {
          code: "3175681170872",
          product_quantity: 250,
          environmental_score_grade: "a-plus",
          environmental_score_score: 100,
          environmental_score_data: { grades: { be: "a-plus", world: "a-plus" }, scores: { be: 100, fr: 102, world: 94 } },
        },
      },
      "3175681170872",
    );
    expect(p.green.score).toBe(94);
    expect(p.green.grade).toBe("a-plus");
    expect(p.green.display).toEqual({ grade: "a-plus", score: 100, basis: "be" });
    expect(p.quantityGrams).toBe(250);
  });

  it("GS-R8: no mixing when the Belgian score is missing", () => {
    const p = mapProduct(
      { product: { ecoscore_grade: "d", ecoscore_score: 42, ecoscore_data: { grades: { be: "c" } } } },
      "12345678",
    );
    expect(p.green.display).toEqual({ grade: "d", score: 42, basis: "world" });
  });

  it("never crashes on wrong types or an empty body", () => {
    const p = mapProduct(
      { product: { product_name: 42, brands: ["x"], categories_tags: "en:x", product_quantity: "abc", nova_group: 7, nutrient_levels: { fat: "very high", salt: "low" }, image_front_small_url: "javascript:alert(1)", environmental_score_grade: "g", environmental_score_score: "61", packagings: [{ material: { id: "en:glass" } }, null] } },
      "12345678",
    );
    expect(p).toMatchObject({ name: null, brand: null, categories: [], quantityGrams: null, nova: null, image: null, nutrientLevels: { salt: "low" } });
    expect(p.green).toMatchObject({ status: "unknown", grade: null, score: 61, display: { grade: null, score: null, basis: null } });
    expect(p.packaging).toEqual([{ material: "en:glass", shape: null }]);
    expect(mapProduct(null, "12345678").code).toBe("12345678");
  });
});

describe("small readers", () => {
  it("quantityGrams accepts numbers and numeric strings above 0", () => {
    expect([quantityGrams("400"), quantityGrams(250), quantityGrams("0"), quantityGrams("2 x 200"), quantityGrams(null)]).toEqual([400, 250, null, null, null]);
  });
  it("safeImage only allows https openfoodfacts.org hosts", () => {
    expect(safeImage("https://images.openfoodfacts.org/a.jpg")).toBe("https://images.openfoodfacts.org/a.jpg");
    expect(safeImage("http://images.openfoodfacts.org/a.jpg")).toBeNull();
    expect(safeImage("https://evil.example/openfoodfacts.org.jpg")).toBeNull();
  });
});

describe("search and taxonomy", () => {
  it("maps the legacy search sample", () => {
    const r = mapSearch(legacySearch);
    expect(r.total).toBe(1440);
    expect(r.items).toHaveLength(5);
    expect(r.items[0]).toMatchObject({ code: "3017620422003", brand: "Ferrero", green: { status: "known", grade: "f", score: 12 }, nutri: { status: "known", grade: "e" } });
  });
  it("summary: score without a valid grade is unknown, no code is dropped", () => {
    expect(mapSummary({ code: "1234", ecoscore_grade: "unknown", ecoscore_score: 50 })?.green).toEqual({ status: "unknown", grade: null, score: null });
    expect(mapSummary({ product_name: "x" })).toBeNull();
    expect(mapSearch("<html>").items).toEqual([]);
  });
  it("taxonomy parents for the requested tag only", () => {
    expect(mapTaxonomyParents(taxonomy, "en:hazelnut-spreads")).toEqual(["en:sweet-spreads", "fr:pates-a-tartiner"]);
    expect(mapTaxonomyParents(taxonomy, "en:other")).toEqual([]);
  });
});
