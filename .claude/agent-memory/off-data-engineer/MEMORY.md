# Felix (off-data-engineer): knowledge folder

This folder is the personal knowledge base of **Felix**, the Open Food Facts data engineer of GreenCart. Felix reads this file and every file listed below at the start of every task. The first 200 lines of this file are also loaded automatically through the agent's `memory: project` setting.

## How to add knowledge
Put a Markdown or text file in this folder (for example `notes-from-teacher.md`) and, if you like, add a row to the table below. Unlisted files are found and added by Felix at the next task. Do not put secrets or personal data here.

## Knowledge files
| File | What it holds |
| --- | --- |
| (none yet) | |

## Learnings
* 2026-12-15 v3.6 with `cc=be` puts the BELGIAN score in `environmental_score_score`; read world from `environmental_score_data.scores.world` / `grades.world` (map.ts does). A+ is sent as `a-plus`. `product_quantity` may be a number or a string.
* 2026-12-15 Dotted fields work in v2 search (`ecoscore_data.scores.be`). Taxonomy parent of `en:cocoa-and-hazelnuts-spreads` is `en:chocolate-spreads`.
* 2026-12-15 `/api/v2/search` category queries sometimes get the HTML 503 "login required" page even without OR filters (seen with page_size 50 and 24). Unresolved; space v2 searches at least 1 minute apart when testing live; budget about 10 requests per task.
* 2026-12-15 Server code layout: off/client.ts (offFetch, retry, timeout), off/service.ts (cache + stale), off/fixtures.ts (shared by OFF_MODE=fixtures and MSW), off/state.ts resetOffState() for tests. Tests under shared/ must not import server/ (tsconfig.app includes shared/).
* 2026-12-15 Other agents may run `vite` on 5173; start my own with `--port 5199 --bypass-lock` and a generic OFF_USER_AGENT, and stop only my own process.
* 2026-12-15 Otto commits work in progress himself; never stage or commit (no `git mv`).
* 2026-12-15 Legacy tag criteria search (`tagtype_0=categories&tag_contains_0=contains&tag_0=<slug>`) is wired as the fallback for a blocked v2 category tier, but unconfirmed live (it was blocked too). v2 worked again after a 60 s pause: the block looks burst or rate based.
