/**
 * Frontend configuration (owner: Kai). Domain constants come from shared/domain so the numbers in
 * copy (About page) and in the calculations can never drift apart.
 */
import type { AboutConfig } from "@/content/copy.en";
import { MIN_GAIN_POINTS } from "@shared/domain/alternatives";
import { DEFAULT_ITEM_WEIGHT_GRAMS } from "@shared/domain/basket";
import { KG_CO2E_PER_KM_PETROL_CAR } from "@shared/domain/explanation";
import { MAX_ALTERNATIVES } from "@shared/contracts";

export const ABOUT_CONFIG: AboutConfig = {
  minGainPoints: MIN_GAIN_POINTS,
  defaultWeightG: DEFAULT_ITEM_WEIGHT_GRAMS,
  kgCo2ePerKm: KG_CO2E_PER_KM_PETROL_CAR,
  maxAlternatives: MAX_ALTERNATIVES,
};

/**
 * Demo barcodes from docs/07 section 9 (real products, used by the "Try an example" pills).
 * The names are product brand names (data), not interface copy.
 */
export const EXAMPLE_PRODUCTS: readonly { name: string; code: string }[] = [
  { name: "Nutella", code: "3017624010701" },
  { name: "Bio-Time", code: "5400141101607" },
  { name: "Oxfam Choco nut", code: "5400164164009" },
];

/** Official badge artwork (doc 02, doc 04, nutrition-rules 3.1). Hotlinked; CSP must allow the host. */
export const BADGE_BASE = "https://static.openfoodfacts.org/images/attributes/dist";

/** Storage keys (ux-flows 2.3, M1, M2). */
export const KEYS = {
  disclaimerSeen: "gc.disclaimerSeen",
  revealed: "gc.revealed",
  whyOpen: "gc.whyOpen",
  nutriOpen: "gc.nutriOpen",
  lastResult: "gc.lastResult",
} as const;
