/**
 * Nutri-Score reason, notes and nutrient levels (owner: Kai, frontend-engineer). Pure functions, no I/O.
 * Rules: docs/specs/nutrition-rules.md 1.3 (reason when unknown), 1.4 (notes when graded), 1.5 (levels).
 * Input is Product.dataFlags (states_tags and misc_tags subset). Copy keys come from these ids.
 * The alternatives guardrail (nutrition-rules 4) lives in shared/domain/alternatives.ts (Felix).
 */
import type { NutriGrade, Product } from "../model";

export type NutriReason =
  | "NS_MISSING_BOTH"
  | "NS_MISSING_CATEGORY"
  | "NS_MISSING_NUTRITION"
  | "NS_NOT_COMPUTED"
  | "NS_MISSING_NUTRIENT"
  | "NS_UNAVAILABLE";

export type NutriNote = "NS_NOTE_FIBRE" | "NS_NOTE_OLD_FORMULA" | "NS_NOTE_FVL_ESTIMATE";

const NUTRIENT_PREFIX = "en:nutriscore-missing-nutrition-data-";
const OLD_FORMULA = /^en:nutriscore-2021-([a-e])-2023-([a-e])$/;

/** 1.3: first matching reason, only when the Nutri-Score status is unknown. */
export function nutriReason(product: Product): { id: NutriReason; nutrient?: string } | null {
  if (product.nutri.status !== "unknown") return null;
  const f = new Set(product.dataFlags);
  const catTodo = f.has("en:categories-to-be-completed");
  const catDone = f.has("en:categories-completed");
  const nutTodo = f.has("en:nutrition-facts-to-be-completed");
  const nutDone = f.has("en:nutrition-facts-completed");
  if (catTodo && nutTodo) return { id: "NS_MISSING_BOTH" };
  if (catTodo && nutDone) return { id: "NS_MISSING_CATEGORY" };
  if (catDone && nutTodo) return { id: "NS_MISSING_NUTRITION" };
  if (catDone) return { id: "NS_NOT_COMPUTED" };
  if (f.has("en:nutriscore-missing-category")) return { id: "NS_MISSING_CATEGORY" };
  const nutrientTag = product.dataFlags.find((t) => t.startsWith(NUTRIENT_PREFIX));
  if (nutrientTag !== undefined) {
    const nutrient = nutrientTag.slice(NUTRIENT_PREFIX.length).replace(/-/g, " ").trim();
    if (nutrient !== "") return { id: "NS_MISSING_NUTRIENT", nutrient };
  }
  return { id: "NS_UNAVAILABLE" };
}

/**
 * 1.4: notes on a graded Nutri-Score, in display order.
 * NS_NOTE_FVL_ESTIMATE is a "Could" whose trigger tag is not documented; Nora asks not to build it
 * before Felix confirms the tag, so it is never returned here.
 */
export function nutriNotes(product: Product): { id: NutriNote; packageGrade?: NutriGrade }[] {
  if (product.nutri.status !== "known" || product.nutri.grade === null) return [];
  const notes: { id: NutriNote; packageGrade?: NutriGrade }[] = [];
  if (product.dataFlags.includes("en:nutriscore-missing-fiber")) notes.push({ id: "NS_NOTE_FIBRE" });
  for (const tag of product.dataFlags) {
    const m = OLD_FORMULA.exec(tag);
    if (m && m[1] !== m[2]) {
      notes.push({ id: "NS_NOTE_OLD_FORMULA", packageGrade: m[1] as NutriGrade });
      break;
    }
  }
  return notes;
}

export const NUTRIENT_ORDER = ["fat", "saturated-fat", "sugars", "salt"] as const;
export type NutrientKey = (typeof NUTRIENT_ORDER)[number];

/** 1.5: the four nutrient levels in fixed order; empty when none is known (hide the block). */
export function nutrientLevelRows(product: Product): { nutrient: NutrientKey; level: string }[] {
  return NUTRIENT_ORDER.flatMap((nutrient) => {
    const level = product.nutrientLevels[nutrient];
    return level ? [{ nutrient, level }] : [];
  });
}
