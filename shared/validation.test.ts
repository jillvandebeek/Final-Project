import { describe, expect, it } from "vitest";
import { cleanBarcode, isValidBarcode, normaliseQuery } from "./validation";

describe("barcode validation", () => {
  it("strips spaces and accepts 8 to 14 digits", () => {
    expect(cleanBarcode(" 3017 6240 10701 ")).toBe("3017624010701");
    expect(isValidBarcode("3017624010701")).toBe(true);
    expect(isValidBarcode("12345678")).toBe(true);
  });
  it("rejects letters, too short and too long codes", () => {
    expect(isValidBarcode("1234567")).toBe(false);
    expect(isValidBarcode("123456789012345")).toBe(false);
    expect(isValidBarcode("30176240107a1")).toBe(false);
  });
});

describe("normaliseQuery", () => {
  it("trims and collapses whitespace", () => {
    expect(normaliseQuery("  hazelnut    spread ")).toBe("hazelnut spread");
  });
  it("rejects too short and too long queries", () => {
    expect(normaliseQuery(" a ")).toBeNull();
    expect(normaliseQuery("x".repeat(101))).toBeNull();
  });
});
