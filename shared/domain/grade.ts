/**
 * Grade helpers (owner: Ada). Pure functions, no I/O.
 * Thresholds and accepted values from docs/04-green-score.md "Grades" and docs/05.
 */
import type { GreenGrade, NutriGrade, ScoreStatus } from "../model";

export const GREEN_GRADES: readonly GreenGrade[] = ["a-plus", "a", "b", "c", "d", "e", "f"];
export const NUTRI_GRADES: readonly NutriGrade[] = ["a", "b", "c", "d", "e"];

/**
 * Accepts "a+" and "a-plus" (doc 04: both spellings seen) and "a".."f" in any case.
 * Everything else ("unknown", "not-applicable", "", null, numbers) is null.
 */
export function normaliseGreenGrade(value: unknown): GreenGrade | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  if (v === "a+" || v === "a-plus") return "a-plus";
  return (GREEN_GRADES as readonly string[]).includes(v) ? (v as GreenGrade) : null;
}

/** Official thresholds: 90 / 75 / 60 / 45 / 30 / 15 (doc 04). */
export function greenGradeFromScore(score: number): GreenGrade {
  if (score >= 90) return "a-plus";
  if (score >= 75) return "a";
  if (score >= 60) return "b";
  if (score >= 45) return "c";
  if (score >= 30) return "d";
  if (score >= 15) return "e";
  return "f";
}

export function normaliseNutriGrade(value: unknown): { status: ScoreStatus; grade: NutriGrade | null } {
  if (typeof value !== "string") return { status: "unknown", grade: null };
  const v = value.trim().toLowerCase();
  if (v === "not-applicable") return { status: "not-applicable", grade: null };
  return (NUTRI_GRADES as readonly string[]).includes(v)
    ? { status: "known", grade: v as NutriGrade }
    : { status: "unknown", grade: null };
}

/** Badge file name part for the official SVGs (doc 02 "Product images"). */
export function greenBadgeSlug(grade: GreenGrade | null): string {
  return grade ?? "unknown";
}
