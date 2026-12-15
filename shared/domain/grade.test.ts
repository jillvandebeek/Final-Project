import { describe, expect, it } from "vitest";
import { greenGradeFromScore, normaliseGreenGrade, normaliseNutriGrade } from "./grade";

describe("normaliseGreenGrade", () => {
  it("accepts both A+ spellings", () => {
    expect(normaliseGreenGrade("a+")).toBe("a-plus");
    expect(normaliseGreenGrade("a-plus")).toBe("a-plus");
  });
  it("lowercases valid grades", () => {
    expect(normaliseGreenGrade("D")).toBe("d");
  });
  it("maps unknown values to null", () => {
    for (const v of ["unknown", "not-applicable", "", null, undefined, 3]) {
      expect(normaliseGreenGrade(v)).toBeNull();
    }
  });
});

describe("greenGradeFromScore (doc 04 thresholds)", () => {
  it.each([
    [90, "a-plus"],
    [89, "a"],
    [75, "a"],
    [61, "b"],
    [50, "c"],
    [35, "d"],
    [15, "e"],
    [14, "f"],
    [-5, "f"],
  ] as const)("%i -> %s", (score, grade) => {
    expect(greenGradeFromScore(score)).toBe(grade);
  });
});

describe("normaliseNutriGrade", () => {
  it("handles known, unknown and not-applicable", () => {
    expect(normaliseNutriGrade("e")).toEqual({ status: "known", grade: "e" });
    expect(normaliseNutriGrade("unknown")).toEqual({ status: "unknown", grade: null });
    expect(normaliseNutriGrade("not-applicable")).toEqual({ status: "not-applicable", grade: null });
  });
});
