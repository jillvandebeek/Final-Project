/**
 * "Why this score" builder (owner: Kai, frontend-engineer). Pure function, no I/O.
 * Turns Product.green into ordered, language neutral parts; UI copy (src/content) turns
 * each part into text. Rules and thresholds: docs/specs/green-score-rules.md (Sven);
 * structure: docs/07 section 3.4. Never put user facing sentences in this file.
 */
import type { Product } from "../model";

export type ExplanationKind =
  | "baseline"
  | "labels"
  | "origins"
  | "packaging"
  | "threatenedSpecies"
  | "total"
  | "co2";

export type Sentiment = "positive" | "negative" | "neutral" | "unknown";

export interface ExplanationPart {
  kind: ExplanationKind;
  /** Points added or removed (baseline: the baseline score; total: the final score); null if unknown. */
  points: number | null;
  sentiment: Sentiment;
  /** Values the copy template needs, e.g. { category: "Chocolate spread with hazelnuts" } or { co2PerPackKg: 3.64 }. */
  values: Record<string, string | number | string[] | null>;
}

export interface Explanation {
  /** false when there is no Green-Score; the UI then shows the reason from reasonFlags. */
  hasScore: boolean;
  estimated: boolean;
  parts: ExplanationPart[];
  /** Product.dataFlags relevant to a missing or estimated score (doc 04 table). */
  reasonFlags: string[];
}

export function buildExplanation(_product: Product): Explanation {
  throw new Error("Not implemented: buildExplanation (see docs/specs/green-score-rules.md)");
}
