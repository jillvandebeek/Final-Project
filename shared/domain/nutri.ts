/**
 * Nutri-Score reason and notes (owner: Kai, frontend-engineer). Pure functions, no I/O.
 * Rules: docs/specs/nutrition-rules.md 1.3 (reason when unknown) and 1.4 (notes when graded).
 * Input is Product.dataFlags (states_tags and misc_tags subset). Copy keys come from these ids.
 */
import type { Product } from "../model";

export type NutriReason =
  | "NS_MISSING_BOTH"
  | "NS_MISSING_CATEGORY"
  | "NS_MISSING_NUTRITION"
  | "NS_NOT_COMPUTED"
  | "NS_MISSING_NUTRIENT"
  | "NS_UNAVAILABLE";

export type NutriNote = "NS_NOTE_FIBRE" | "NS_NOTE_OLD_FORMULA" | "NS_NOTE_FVL_ESTIMATE";

export function nutriReason(_product: Product): { id: NutriReason; nutrient?: string } | null {
  throw new Error("Not implemented: nutriReason (see docs/specs/nutrition-rules.md 1.3)");
}

export function nutriNotes(_product: Product): { id: NutriNote; packageGrade?: string }[] {
  throw new Error("Not implemented: nutriNotes (see docs/specs/nutrition-rules.md 1.4)");
}
