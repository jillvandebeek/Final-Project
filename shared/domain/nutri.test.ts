import { describe, expect, it } from "vitest";
import { nutrientLevelRows, nutriNotes, nutriReason } from "./nutri";
import { bioTime, nutella } from "./__fixtures__/products";
import type { Product } from "../model";

const unknownWith = (dataFlags: string[]): Product => bioTime({ dataFlags });

describe("nutriReason (nutrition-rules 1.3)", () => {
  it.each([
    ["R1", ["en:categories-to-be-completed", "en:nutrition-facts-to-be-completed"], "NS_MISSING_BOTH"],
    ["R2", ["en:categories-to-be-completed", "en:nutrition-facts-completed"], "NS_MISSING_CATEGORY"],
    ["R3", ["en:categories-completed", "en:nutrition-facts-to-be-completed"], "NS_MISSING_NUTRITION"],
    ["R4", ["en:categories-completed", "en:nutrition-facts-completed"], "NS_NOT_COMPUTED"],
    ["R5", ["en:nutriscore-missing-category"], "NS_MISSING_CATEGORY"],
    ["R7", [], "NS_UNAVAILABLE"],
  ])("%s", (_id, flags, expected) => {
    expect(nutriReason(unknownWith(flags))?.id).toBe(expected);
  });

  it("R6: missing nutrient name from the tag", () => {
    expect(nutriReason(unknownWith(["en:nutriscore-missing-nutrition-data-sodium"]))).toEqual({
      id: "NS_MISSING_NUTRIENT",
      nutrient: "sodium",
    });
  });

  it("R8: a graded product never gets a reason", () => {
    expect(nutriReason(nutella({ dataFlags: ["en:categories-to-be-completed"] }))).toBeNull();
  });

  it("not applicable gets no reason", () => {
    expect(nutriReason(bioTime({ nutri: { status: "not-applicable" } }))).toBeNull();
  });
});

describe("nutriNotes (nutrition-rules 1.4)", () => {
  it("T1: Nutella has the fibre note and no version note", () => {
    expect(nutriNotes(nutella())).toEqual([{ id: "NS_NOTE_FIBRE" }]);
  });

  it("T2: old formula note with the package grade", () => {
    expect(nutriNotes(nutella({ dataFlags: ["en:nutriscore-2021-d-2023-e"] }))).toEqual([
      { id: "NS_NOTE_OLD_FORMULA", packageGrade: "d" },
    ]);
  });

  it("T3 and T4: same grade or malformed tag gives no note", () => {
    expect(nutriNotes(nutella({ dataFlags: ["en:nutriscore-2021-e-2023-e"] }))).toEqual([]);
    expect(nutriNotes(nutella({ dataFlags: ["en:nutriscore-2021-x"] }))).toEqual([]);
  });

  it("FVL estimate is not built (Could, tag not confirmed)", () => {
    expect(nutriNotes(nutella({ dataFlags: ["en:nutrition-fruits-vegetables-legumes-estimate-from-ingredients"] }))).toEqual([]);
  });

  it("unknown Nutri-Score has no notes", () => {
    expect(nutriNotes(bioTime({ dataFlags: ["en:nutriscore-missing-fiber"] }))).toEqual([]);
  });
});

describe("nutrientLevelRows (nutrition-rules 1.5)", () => {
  it("T6: fixed order fat, saturated fat, sugars, salt", () => {
    expect(nutrientLevelRows(nutella())).toEqual([
      { nutrient: "fat", level: "high" },
      { nutrient: "saturated-fat", level: "high" },
      { nutrient: "sugars", level: "high" },
      { nutrient: "salt", level: "low" },
    ]);
  });

  it("T5: empty levels hide the block", () => {
    expect(nutrientLevelRows(bioTime())).toEqual([]);
  });
});
