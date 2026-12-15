import { describe, expect, it } from "vitest";
import { getConfig } from "../config";
import { alternativesUrl, legacyCategoryUrl } from "./endpoints";

const cfg = getConfig({});

describe("endpoints", () => {
  it("alternatives v2 URL: one category, optional Belgium, page size 24, no sort", () => {
    const u = new URL(alternativesUrl(cfg, "en:hazelnut-spreads", false));
    expect(u.pathname).toBe("/api/v2/search");
    expect(u.searchParams.get("countries_tags")).toBeNull();
    expect(u.searchParams.get("page_size")).toBe("24");
    expect(u.searchParams.get("sort_by")).toBeNull();
  });
  it("legacy category URL uses the documented tag criteria", () => {
    const u = new URL(legacyCategoryUrl(cfg, "en:hazelnut-spreads", true));
    expect(u.origin + u.pathname).toBe("https://world.openfoodfacts.org/cgi/search.pl");
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      json: "1",
      action: "process",
      tagtype_0: "categories",
      tag_contains_0: "contains",
      tag_0: "hazelnut-spreads",
      tagtype_1: "countries",
      tag_1: "belgium",
    });
    expect(u.searchParams.get("fields")).toContain("ecoscore_score");
  });
  it("legacy category URL refuses anything but ^en:[a-z0-9-]+$", () => {
    for (const bad of ["fr:pates-a-tartiner", "en:a&tag_1=x", "en:Spreads", "en:", "https://evil.example"]) {
      expect(() => legacyCategoryUrl(cfg, bad, false)).toThrow();
    }
  });
});
