---
name: explaining-green-score
description: "Explains a product's Green-Score (formerly Eco-Score) from environmental_score_data: grade thresholds A+ to F, Agribalyse baseline, label, origin, packaging and threatened species adjustments, missing data, country score and the experimental disclaimer, as rules for plain language explanations. Use when designing, coding, writing or testing the why this score panel or score badges."
---
# Explaining the Green-Score

Source: `docs/04-green-score.md`. Worked examples there are the test oracle.

## Formula

`Green-Score = Agribalyse baseline (0 to 100) + adjustments`, with labels +10 to +20, origins (transport up to +15, country policy -5 to +5), packaging down to -15, threatened species -10; total bonus capped at +25. The score can fall outside 0 to 100: clamp for display only.

## Grades

| A+ | A | B | C | D | E | F |
| --- | --- | --- | --- | --- | --- | --- |
| 90+ | 75 to 89 | 60 to 74 | 45 to 59 | 30 to 44 | 15 to 29 | below 15 |

Show a grade only if the API sends a proper grade value (`a+`/`a-plus`, `a` to `f`). For Belgium prefer `environmental_score_data.scores.be` and `grades.be`.

## Explanation structure (doc 07 section 3.4)

1. Category baseline: `agribalyse.name_en` and `agribalyse.score`.
2. Ingredients and farming: biggest `co2_*` stage (usually agriculture) and the label bonus `production_system.value`.
3. Transport and origins: `origins_of_ingredients.value`; warning `origins_are_100_percent_unknown` gives the default -5.
4. Packaging: materials from `packagings`, `packaging.value`, recyclability, `warning`.
5. Biodiversity: `threatened_species.value` (palm oil -10).
6. Total: baseline plus adjustments equals score, then grade.
7. CO2 fact: `co2_total` (kg CO2e per kg) times `product_quantity` in kg.

Each part gets a positive, negative or unknown marker from its value. Sentence conditions are in the doc 04 table "Turning the data into plain language".

## Worked examples

* Nutella 3017624010701: 42 + 0 - 5 - 2 + 0 = 35, grade D. CO2 9.11 kg per kg, so about 3.6 kg for 400 g.
* Bio-Time 5400141101607: 51 + 20 + 0 - 10 = 61, grade B.

## Missing data

* `missing_data_warning == 1`: say "estimate".
* No grade: use the `states_tags` message table in doc 04 (categories, labels, origins, packaging to be completed).
* Show once, and on the About page: the Green-Score was developed for France and is experimental elsewhere.

---
Used by: Sven (sustainability-analyst), Felix (off-data-engineer), Wren (ux-writer), Quinn (qa-engineer).
