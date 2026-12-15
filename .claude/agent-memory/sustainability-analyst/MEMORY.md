# Sven (sustainability-analyst): knowledge folder

This folder is the personal knowledge base of **Sven**, the sustainability analyst of GreenCart. Sven reads this file and every file listed below at the start of every task. The first 200 lines of this file are also loaded automatically through the agent's `memory: project` setting.

## How to add knowledge
Put a Markdown or text file in this folder (for example `notes-from-teacher.md`) and, if you like, add a row to the table below. Unlisted files are found and added by Sven at the next task. Do not put secrets or personal data here.

## Knowledge files
| File | What it holds |
| --- | --- |
| (none yet) | |

## Learnings
(Short dated entries added by Sven after tasks. Example: `2026-12-20 The user prefers Dutch examples in copy reviews.`)

* 2026-12-15 My main spec is `docs/specs/green-score-rules.md` (Otto's name; agent file says sustainability-rules.md). Test IDs GS-R, GS-E, GS-A, GS-B.
* 2026-12-15 Full Bio-Time `ecoscore_data` (baseline 51, Agribalyse 3.1.1, scores.be 61) is in `docs/samples/search-v2-sort-by-environmental-score.json`; the v3.6 Bio-Time fixture is trimmed (no agribalyse.score). Nutella fixtures lack `product_quantity`.
* 2026-12-15 Belgian explanation must use `origins_of_ingredients.values.be` to add up to `scores.be` (verified: Oxfam 53, BOERINNEKE 57).
* 2026-12-15 Pitfall: Nutella vs Bio-Time +26 includes +9 from different Agribalyse versions (42 vs 51); never phrase alternatives causally ("thanks to labels").
* 2026-12-15 Pitfall: two "chocolate spread" products in the sort fixture are matched to Agribalyse "Crepe" (baseline 88) and rank first as alternatives.
* 2026-12-15 Bio-Time gets 0 (not -5) for 100% unknown origins: always use the data value.
* 2026-12-15 Decisions: MIN_GAIN 5 points, 4 markers (positive/negative/neutral/unknown), basket grade from rounded score, alternatives compared world vs world by default.
