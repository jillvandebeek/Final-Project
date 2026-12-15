# Open Food Facts live checks (15 December 2026)

Owner: Felix (off-data-engineer). Requests sent from the development session to `https://world.openfoodfacts.org`, about 6 seconds apart, each with a custom User-Agent (`GreenCart/0.1 (proof of concept)`) and `fields=`. Five research requests plus the `npm run dev` curl checks listed at the end. All responses were `content-type: application/json; charset=utf-8`.

## Findings

| # | Request | Result | Finding |
| --- | --- | --- | --- |
| L1 | `/api/v2/search?categories_tags=en:cocoa-and-hazelnuts-spreads&countries_tags=en:belgium&page_size=5&fields=code,product_name,ecoscore_grade,ecoscore_score,ecoscore_data.scores.be,ecoscore_data.grades.be` | 200, count 302 | **Dotted fields work in v2 search.** Each product came back with `ecoscore_data: { grades: { be: "c" }, scores: { be: 46 } }` and nothing else from `ecoscore_data`. Example: Nocciolata Bio world 42 D, Belgium 46 C. Closes green-score-rules open point 4 and the ADR 003 question for `scores.be` and `grades.be` (the CO2 path `ecoscore_data.agribalyse.co2_total` was not tested). |
| L2 | `/api/v2/taxonomy?tagtype=categories&tags=en:cocoa-and-hazelnuts-spreads&fields=name,parents,children&lc=en` | 200 | `{"en:cocoa-and-hazelnuts-spreads":{"name":{"en":"Cocoa and hazelnuts spreads"},"parents":["en:chocolate-spreads","en:hazelnut-spreads"]}}`. No `children` key when there are none. Tier 3 parent for Nutella and Bio-Time is therefore `en:chocolate-spreads` (first `en:` parent). Closes green-score-rules open point 6. |
| L3 | `/api/v2/search?categories_tags=en:lentils&page_size=50&fields=code,product_name,ecoscore_grade,ecoscore_score` | 200, count 3098 | **The A+ grade value is `"a-plus"`** in v2 search (23 of 50 products). Scores above 100 occur (107 seen). No `"a+"` seen. |
| L4 | `/api/v3.6/product/3175681170872.json?fields=...,environmental_score_data.grades,environmental_score_data.scores&cc=be&lc=en` | 200 | v3.6 also sends `environmental_score_grade: "a-plus"`. `product_quantity` came back as a **number** (`250`), while the fixtures have a string (`"400"`): accept both. |
| L5 | same product, same fields, **without `cc`** | 200 | **`cc=be` changes the top level score.** With `cc=be`: `environmental_score_score` 100 (= `scores.be`). Without `cc`: 94 (= `scores.world`; `scores.fr` 102). v2 search (no `cc`) gave `ecoscore_score` 94. |

## Consequences applied in code

* `server/off/map.ts` reads the **world** grade and score from `environmental_score_data.scores.world` / `grades.world` first and falls back to the top level `environmental_score_*` then `ecoscore_*`. Our product read uses `cc=be`, so the top level value is the Belgian one and would break the "world vs world" comparison of green-score-rules 3.4. The `world` key is in every fixture's `scores` map.
* Grade normalising already accepts `a-plus` and `a+`; no change needed.
* `quantityGrams` accepts a number or a numeric string.
* Alternatives keep the world basis (contract `basis: "world"`). Switching to a Belgian basis is now possible (L1) and is a proposal for Ada and Sven, not built.

## dev server checks (`npm run dev`, curl)

| # | Our route | OFF calls | Result |
| --- | --- | --- | --- |
| D1 | `/api/product/3017624010701` | 1 v3.6 product read | see report |
| D2 | `/api/search?q=nutella` | 1 legacy search | see report |
| D3 | `/api/alternatives/3017624010701` | product from cache, 1 v2 search (tier 1 enough) | see report |
