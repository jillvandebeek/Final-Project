---
name: scoring-the-basket
description: "Defines and checks the GreenCart basket score: weight per item from product_quantity times units, weighted average Green-Score over scored items, grade from the official thresholds, coverage, default weight flag, total CO2, the car km comparison and the best swap. Use when specifying, coding or testing anything about the basket total."
---
# Scoring the basket

Source: `docs/07-greencart-build-plan.md` section 3.6. The OFF API has no basket; this is our own method and must be explained on the About page.

## Method

1. Weight per item: `w = product_quantity (g or ml) × units`. Missing `product_quantity`: default 500 g per unit and a flag "weight estimated".
2. Basket score: `Σ(score × w) / Σ w` over items that have a numeric score only.
3. Grade: thresholds 90, 75, 60, 45, 30, 15 (A+ to F).
4. Coverage: "score based on n of m products".
5. CO2: `Σ co2_total (kg per kg) × w (kg)` over items with Agribalyse data; show "about X kg CO2e" and "about Y km by petrol car" with 0.19 kg CO2e per km.
6. Biggest impact item: highest `co2_total × w`.
7. Best swap: the item whose replacement by its top alternative raises the basket score the most.
8. Optional second number: Nutri-Score average (nutrition-expert decides how).

## Worked example (use as a test)

| Item | Score | Weight | score × w |
| --- | --- | --- | --- |
| Nutella 400 g × 1 | 35 | 400 | 14,000 |
| Bio-Time 400 g × 2 | 61 | 800 | 48,800 |
| Unknown product × 1 | none | 500 (flagged) | excluded |

Score = 62,800 / 1,200 = 52.3, grade C. Coverage 2 of 3.
CO2 for Nutella: 9.11 × 0.4 = 3.64 kg.

## Edge cases

* Empty basket or no scored items: no grade, explain why.
* Score outside 0 to 100: use the raw value in the average, clamp only for display.
* Mixed units (ml vs g): treat as equal for the PoC and document the assumption.
* Refresh with one batch search call; keep the last known values when offline.

---
Used by: Sven (sustainability-analyst), Bram (behavioral-economist), Felix (off-data-engineer), Quinn (qa-engineer).
