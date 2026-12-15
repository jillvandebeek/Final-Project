---
name: interpreting-nutri-score
description: "Interprets the Nutri-Score (2023 version) for GreenCart: grades A to E, points, exempt categories, missing data messages from states_tags and misc_tags, official badge assets, and how health is shown next to the Green-Score without food shaming. Use for Nutri-Score display, explanations, the health guardrail on alternatives, or tests."
---
# Interpreting the Nutri-Score

Source: `docs/05-nutri-score-and-health-data.md`.

## Facts

* Grades `a` (best) to `e`; `unknown` and `not-applicable` mean no grade. `nutriscore_score` are points, lower is better.
* OFF computes the 2023 version, which needs nutrition facts, the ingredient list and the category. `misc_tags` show both versions, for example `en:nutriscore-2021-e-2023-e`.
* Negative points: energy, sugars, saturated fat, salt. Positive: fibre, protein, fruits, vegetables and legumes.
* Exempt categories (water, coffee, herbs, ...) show "not applicable", never "bad".

## Missing data messages

| Condition | Message idea |
| --- | --- |
| `en:categories-completed`, no grade | No Nutri-Score; the category may be an exception |
| `en:nutrition-facts-to-be-completed` | Nutrition facts are missing |
| `en:categories-to-be-completed` | The category is missing |
| `misc_tags` `en:nutriscore-missing-fiber` | Fibre not given, its positive effect is not counted |

## Display rules

* Use only the official badges `nutriscore-{a|b|c|d|e|unknown|not-applicable}.svg`; the transition logos `nutriscore-{grade}-new-{en|fr|nl|de|lb}.svg` avoid confusion with the old formula.
* Show grade with letter and text, not colour alone.
* Neutral tone: describe, do not moralise ("high in sugars" from `nutrient_levels`, not "unhealthy").
* No medical advice; data may be incomplete.

## Health guardrail for alternatives

Default proposal for nutrition-expert to confirm: an alternative may be at most one Nutri-Score grade worse than the original, and when Green-Scores tie, the better Nutri-Score wins. Unknown Nutri-Score is allowed but flagged.

---
Used by: Nora (nutrition-expert), Felix (off-data-engineer), Wren (ux-writer), Quinn (qa-engineer).
