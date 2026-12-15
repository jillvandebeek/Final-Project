import { describe, expect, it } from "vitest";
import { displayGreen, greenGradeFromScore, normaliseGreenGrade, normaliseNutriGrade, normaliseScore } from "./grade";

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

describe("normaliseNutriGrade fallback (nutrition-rules 1.2)", () => {
  it("uses nutrition_grades only when nutriscore_grade is empty", () => {
    expect(normaliseNutriGrade("", "d")).toEqual({ status: "known", grade: "d" });
    expect(normaliseNutriGrade(undefined, "b")).toEqual({ status: "known", grade: "b" });
    expect(normaliseNutriGrade("e", "a")).toEqual({ status: "known", grade: "e" });
  });
});

describe("normaliseScore (green-score-rules 1.3)", () => {
  it("accepts numbers and numeric strings only", () => {
    expect(normaliseScore(35)).toBe(35);
    expect(normaliseScore("61")).toBe(61);
    expect(normaliseScore("-3.5")).toBe(-3.5);
    expect(normaliseScore("abc")).toBeNull();
    expect(normaliseScore(Number.NaN)).toBeNull();
  });
});

describe("displayGreen (green-score-rules 1.4)", () => {
  it("prefers the Belgian grade and score together", () => {
    expect(displayGreen({ beGrade: "c", beScore: 53, worldGrade: "c", worldScore: 50 })).toEqual({
      grade: "c",
      score: 53,
      basis: "be",
    });
  });
  it("falls back to world and never mixes contexts", () => {
    expect(displayGreen({ beGrade: "c", beScore: null, worldGrade: "d", worldScore: 42 })).toEqual({
      grade: "d",
      score: 42,
      basis: "world",
    });
  });
  it("is unknown without a valid grade, even with a score", () => {
    expect(displayGreen({ beGrade: null, beScore: 40, worldGrade: null, worldScore: 40 })).toEqual({
      grade: null,
      score: null,
      basis: null,
    });
  });
});
