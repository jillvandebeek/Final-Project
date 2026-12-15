# Open Food Facts live checks (15 December 2026)

Owner: Felix (off-data-engineer). Requests sent from the development session to `https://world.openfoodfacts.org`, about 6 seconds apart, each with a custom User-Agent (`GreenCart/0.1 (proof of concept)`) and `fields=`. Fifteen requests in total: L1 to L9 below plus the `npm run dev` checks D1 to D5 (D5 made 2 OFF calls). Successful responses were `content-type: application/json; charset=utf-8`; the blocked ones were `text/html`.

## Findings

| # | Request | Result | Finding |
| --- | --- | --- | --- |
| L1 | `/api/v2/search?categories_tags=en:cocoa-and-hazelnuts-spreads&countries_tags=en:belgium&page_size=5&fields=code,product_name,ecoscore_grade,ecoscore_score,ecoscore_data.scores.be,ecoscore_data.grades.be` | 200, count 302 | **Dotted fields work in v2 search.** Each product came back with `ecoscore_data: { grades: { be: "c" }, scores: { be: 46 } }` and nothing else from `ecoscore_data`. Example: Nocciolata Bio world 42 D, Belgium 46 C. Closes green-score-rules open point 4 and the ADR 003 question for `scores.be` and `grades.be` (the CO2 path `ecoscore_data.agribalyse.co2_total` was not tested). |
| L2 | `/api/v2/taxonomy?tagtype=categories&tags=en:cocoa-and-hazelnuts-spreads&fields=name,parents,children&lc=en` | 200 | `{"en:cocoa-and-hazelnuts-spreads":{"name":{"en":"Cocoa and hazelnuts spreads"},"parents":["en:chocolate-spreads","en:hazelnut-spreads"]}}`. No `children` key when there are none. Tier 3 parent for Nutella and Bio-Time is therefore `en:chocolate-spreads` (first `en:` parent). Closes green-score-rules open point 6. |
| L3 | `/api/v2/search?categories_tags=en:lentils&page_size=50&fields=code,product_name,ecoscore_grade,ecoscore_score` | 200, count 3098 | **The A+ grade value is `"a-plus"`** in v2 search (23 of 50 products). Scores above 100 occur (107 seen). No `"a+"` seen. |
| L4 | `/api/v3.6/product/3175681170872.json?fields=...,environmental_score_data.grades,environmental_score_data.scores&cc=be&lc=en` | 200 | v3.6 also sends `environmental_score_grade: "a-plus"`. `product_quantity` came back as a **number** (`250`), while the fixtures have a string (`"400"`): accept both. |
| L5 | same product, same fields, **without `cc`** | 200 | **`cc=be` changes the top level score.** With `cc=be`: `environmental_score_score` 100 (= `scores.be`). Without `cc`: 94 (= `scores.world`; `scores.fr` 102). v2 search (no `cc`) gave `ecoscore_score` 94. |
| L6 | alternatives tier 1 exactly as built by `alternativesUrl()` (`page_size=50`, our 11 fields, `:` and `,` percent encoded by `URLSearchParams`) | **503 HTML** | `content-type: text/html`, title "Page accessible to users with an Open Food Facts account". |
| L7 | same as L6 with literal `:` and `,` | **503 HTML** | Encoding is not the cause. |
| L8 | same as L6 with `page_size=24` (the doc 03 example value) | 200 JSON | count 302, 24 products. |
| L9 | legacy tag criteria (doc 03, doc 07 3.2): `/cgi/search.pl?action=process&json=1&tagtype_0=categories&tag_contains_0=contains&tag_0=cocoa-and-hazelnuts-spreads&tagtype_1=countries&tag_contains_1=contains&tag_1=belgium&page_size=24&fields=...` (22:23:58) | **503 HTML** | The legacy tag search is blocked the same way, so the syntax and the category filtering are **still not confirmed**. |

## Consequences applied in code

* `server/off/map.ts` reads the **world** grade and score from `environmental_score_data.scores.world` / `grades.world` first and falls back to the top level `environmental_score_*` then `ecoscore_*`. Our product read uses `cc=be`, so the top level value is the Belgian one and would break the "world vs world" comparison of green-score-rules 3.4. The `world` key is in every fixture's `scores` map.
* Grade normalising already accepts `a-plus` and `a+`; no change needed.
* `quantityGrams` accepts a number or a numeric string.
* `ALTERNATIVES_PAGE_SIZE` lowered from 50 to 24 (L6 to L8).
* Alternatives keep the world basis (contract `basis: "world"`). Switching to a Belgian basis is now possible (L1) and is a proposal for Ada and Sven, not built.

## dev server checks (`npm run dev` on a separate port, curl, generic User-Agent through `OFF_USER_AGENT`)

| # | Our route | OFF calls | Result |
| --- | --- | --- | --- |
| D1 | `/api/product/3017624010701` | 1 v3.6 product read | 200. Display D 35 basis be, world D 35, adjustments 0 / -5 / -2 / null, baseline 42, estimated, Nutri-Score E 31, glass jar. Live Nutella now has `product_quantity` 400 (the samples do not). |
| D2 | `/api/search?q=nutella` | 1 legacy search | 200. total 1101, 19 items (one product without a usable code dropped), `Netlify-Vary: query=q`. |
| D3 | `/api/alternatives/3017624010701` (page size 50) | product from cache, 1 v2 search | **503 upstream_unavailable**: OFF sent the HTML 503 page; handled as designed, 1 attempt, no retry. |
| D4 | same after the change to page size 24 | 1 v2 search | **Still 503 HTML.** |
| D5 | same, fresh dev server, with the legacy fallback built in (22:25, more than 60 s after L9) | 1 product read, 1 v2 search (JSON, so no fallback call) | **200, status ok, 5 tier 1 items**: Nocciolata original 55 (+20, organic), Nocciolata Intense 53 (+18), Delhaize Hazelnootpasta 50 (+15, organic and fair trade), Carrefour BIO 46 (+11), Boni 42 (+7, organic and fair trade). All Nutri-Score E, comparison `same`. |

## Open: v2 search blocked intermittently

L8 (curl, page size 24) succeeded, yet D4 a minute later (Node `fetch`, page size 24) got the HTML page again. So the block is not a clean page size rule (L3 also used `page_size=50` successfully, with 4 fields). Keeping 24 is still sensible: it is the documented example and halves the response size. Candidates, all untested: a rate or burst rule per IP on `/api/v2/search` (L6, L7, L8, D3, D4 were five v2 searches within about 4 minutes), a header difference (our client sends `Accept: application/json`, curl sends `Accept: */*`), or a server side change today. docs 01 to 08 do not document any of these. I stopped at 12 requests to stay polite. Next step needs a fresh, small budget and spacing of at least a minute between v2 searches. **Fallback built (orchestrator decision):** when a v2 category tier gets the HTML page, `searchCategory()` tries the same tier once through the legacy tag criteria URL (`legacyCategoryUrl()`, tag value without the `en:` prefix as in the doc examples, `tag_1=belgium` only on Belgian tiers, search bucket, same mapping). It is covered by MSW tests but unconfirmed live (L9 was blocked as well). D5 then succeeded on v2 directly, which supports the burst or rate theory over a fixed rule. Until confirmed, the app shows "search temporarily unavailable" for alternatives when OFF blocks, and the memory and CDN caches keep successful results for 24 h.

## Comparison basis (orchestrator decision)

Alternatives stay world versus world in the first draft. A Belgian basis (dotted `ecoscore_data.scores.be` and `grades.be` in the v2 fields, L1) is a later improvement; it would need the same fields in the legacy fallback, which is unverified.
