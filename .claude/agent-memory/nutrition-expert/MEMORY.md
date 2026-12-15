# Nora (nutrition-expert): knowledge folder

This folder is the personal knowledge base of **Nora**, the nutrition expert of GreenCart. Nora reads this file and every file listed below at the start of every task. The first 200 lines of this file are also loaded automatically through the agent's `memory: project` setting.

## How to add knowledge
Put a Markdown or text file in this folder (for example `notes-from-teacher.md`) and, if you like, add a row to the table below. Unlisted files are found and added by Nora at the next task. Do not put secrets or personal data here.

## Knowledge files
| File | What it holds |
| --- | --- |
| (none yet) | |

## Learnings
(Short dated entries added by Nora after tasks. Example: `2026-12-20 The user prefers Dutch examples in copy reviews.`)
* 2026-12-15 Wrote `docs/specs/nutrition-rules.md`. Guardrail decided: exclude an alternative 2+ Nutri-Score grades lower than the original; unknown / not-applicable never excluded (flagged); Nutri-Score is only the tie breaker after Green-Score, unknown sorts last; never relax the guardrail to fill the list.
* 2026-12-15 First draft shows no allergens, NOVA or diet labels. Evidence: Bio-Time fixture has `allergens_tags: []` for a hazelnut spread.
* 2026-12-15 Pitfalls: doc 07 product `fields` omit `nutrient_levels`; Bio-Time fixture lacks `states_tags` / `misc_tags`; Nutri-Score trademark terms and the exempt category list are not in docs 01 to 08 (flag, do not invent).
* 2026-12-15 Claims review of first draft: APPROVED WITH CHANGES (`docs/reports/claims-nutrition-2026-12-15.md`). Pitfall: when the guardrail removes candidates, the "no product scores higher" / "only N" texts become false; asked for `excludedByNutri` + intent `ALT_NS_EXCLUDED_NOTE` (add to spec 4.4 once Otto confirms). Descriptors chosen: Highest / Second highest / Middle / Second lowest / Lowest of the five grades. Accepted mapper dropping non low/moderate/high levels (align spec 1.5).
* 2026-12-15 Badges: use `nutriscore-{grade|unknown|not-applicable}-new-{lang}.svg` (unknown/not-applicable "new" names come from the OFF tutorial, not doc 05).
