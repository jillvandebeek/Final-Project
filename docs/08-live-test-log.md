# 8. Live test log (15 December 2026)

To check the documentation against reality, I sent a small number of read requests to the production API (`https://world.openfoodfacts.org`). All requests used a custom User-Agent (`GreenCart/0.1 (student project, API research)`) and `fields=` to keep responses small. I waited 6 to 8 seconds between requests to stay well below the limits (15 product / 10 search per minute). About 30 requests in total.

Trimmed copies of the responses are in [`samples/`](samples/). Per-country maps (about 65 keys) are cut down to `be`, `fr`, `nl`, `world` there.

## Product reads

| # | Request | Result | Finding |
| --- | --- | --- | --- |
| 1 | `/api/v2/product/3017624010701.json?fields=...` | 200 | Returns `ecoscore_grade: "d"`, `ecoscore_score: 35`. `environmental_score_*` not returned. `schema_version: 998`. |
| 2 | `/api/v3/product/3017624010701.json?fields=...` | 200 | Plain v3 = v3.0: still `ecoscore_*`. v3 envelope (`status`, `result`, `errors`, `warnings`). `schema_version: 999`. |
| 3 | `/api/v3.6/product/3017624010701.json?fields=...` | 200 | **`environmental_score_grade` / `environmental_score_score`**. `schema_version: 1004`. |
| 4 | v3.6 with `fields=environmental_score_data,packagings,...&cc=be` | 200 | Full breakdown: agribalyse score 42, origins -5, packaging -2, labels 0 → 35. Per country maps for grades, scores, transport. |
| 5 | v3.6 `fields=knowledge_panels&knowledge_panels_included=environmental_score,packaging,origins_of_ingredients,carbon_footprint` | 200 | Only an empty `root` panel. Filter did not work as I used it. |
| 6 | v3.6 `fields=knowledge_panels&lc=en&cc=be` | 200, 52 KB | 57 panels incl. `environment_card`, `environmental_score_*`, `carbon_footprint` ("911 g CO2e per 100 g, equal to driving 4.7 km in a petrol car"). |
| 7 | `/api/v2/product/0000000000017.json` | **200** | `{"status":0,"status_verbose":"no code or invalid code"}` |
| 8 | `/api/v3.6/product/0000000000017.json` | **404** | `status: "failure"`, `result.id: "product_not_found"`, plus a warning `different_normalized_product_code` (the code was normalized to `00000017`). |
| 9 | v3.6 `fields=attribute_groups&lc=en` | 200 | Attribute groups incl. `environment.ecoscore` match 35 "Green-Score D". |
| 10 | v3.6 Bio-Time `5400141101607` with dotted fields (`environmental_score_data.adjustments`, `environmental_score_data.agribalyse.co2_total`, ...) | 200 | **Dotted field paths work.** Grade B 61: labels +20, packaging -10, origins 0. |

Headers on all responses: `content-type: application/json; charset=utf-8`, **`access-control-allow-origin: *`**, `access-control-allow-headers` includes `User-Agent` and `X-User-Agent`, `access-control-expose-headers: Content-Length,Content-Range,Retry-After`. **No `X-RateLimit` headers.** Response times about 0.6 s.

## Searches

| # | Request (all `/api/v2/search` unless noted) | Result | Finding |
| --- | --- | --- | --- |
| 11 | `categories_tags=en:hazelnut-spreads&countries_tags=en:belgium&sort_by=environmental_score_score&page_size=5` | 200 | count 334. Returns `ecoscore_*` names only. Better scores first, but not strictly sorted. |
| 12 | same with `sort_by=ecoscore_score` | 200 | Order not by score (42, 29, 55, 35, 40). |
| 13 | `categories_tags=en:hazelnut-spreads&environmental_score_grade=a\|b` | **503 HTML** | "Page accessible to users with an Open Food Facts account. Due to heavy abuse by LLMs and scrapers..." |
| 14 | `/cgi/search.pl?search_terms=hazelnut spread&search_simple=1&action=process&json=1&page_size=5` | 200 | Full text works. count 1440, popularity order. `ecoscore_*` names. |
| 15 | `ecoscore_grade_tags=b` | 200 | count 0 (not a valid filter). |
| 16 | `ecoscore_tags=a\|b` | **503 HTML** | Blocked. |
| 17 | `ecoscore_tags=b` | **503 HTML** | Blocked even with a single value. |
| 18 | `sort_by=ecoscore_score&page_size=10` (category only) | 200 | Not sorted by score. |
| 19 | `nutrition_grades_tags=a\|b\|c` | **503 HTML** | OR with pipe blocked. |
| 20 | `nutrition_grades_tags=c` | 200 | count 126, all Nutri-Score c. Single value filter works. |
| 21 | `labels_tags=en:organic` | 200 | count 881. |
| 22 | category only | 200 | count 3532. |
| 23 | category + `countries_tags=en:belgium` | 200 | count 334. |
| 24 | `environmental_score_tags=b` | 200 | count 71 but results mix grades b and c. Not an exact filter. |
| 25 | category + Belgium + `sort_by=environmental_score_score`, with `ecoscore_data` | 200 | Scores in order 68, 68, 55(be 59), 61, 50(be 53), 55, 42(be 57), 55. Not strictly sorted by world or Belgian score. |

## Taxonomy and suggestions

| # | Request | Result | Finding |
| --- | --- | --- | --- |
| 26 | `/api/v3/taxonomy_suggestions?tagtype=categories&string=hazelnut&lc=en` | 200 | `{"status":"success","suggestions":["Hazelnut butters", ..., "Hazelnut spreads", ...]}` |
| 27 | `/cgi/suggest.pl?tagtype=categories&term=hazelnut&lc=en` | 200 | Same list as a plain JSON array. |
| 28 | `/api/v2/taxonomy?tagtype=categories&tags=en:hazelnut-spreads&fields=name,parents,children&lc=en` | 200 | parents `en:sweet-spreads`, `fr:pates-a-tartiner`; child `en:cocoa-and-hazelnuts-spreads`. |

## Follow up checks (15 December 2026, Felix, build phase)

Twelve more requests, same polite rules. Details: [specs/off-live-checks-2026-12-15.md](specs/off-live-checks-2026-12-15.md).

| # | Request | Result | Finding |
| --- | --- | --- | --- |
| 29 | v2 search with `fields=...,ecoscore_data.scores.be,ecoscore_data.grades.be` | 200 | Dotted fields work in v2 search too. |
| 30 | `/api/v2/taxonomy?tagtype=categories&tags=en:cocoa-and-hazelnuts-spreads&fields=name,parents,children&lc=en` | 200 | parents `en:chocolate-spreads`, `en:hazelnut-spreads`. |
| 31 | v2 search `categories_tags=en:lentils` | 200 | A+ is sent as `a-plus`; scores up to 107. |
| 32, 33 | v3.6 product 3175681170872 with and without `cc=be` | 200 | `environmental_score_score` follows `cc` (100 with `cc=be`, 94 without = `scores.world`). `product_quantity` can be a number. |
| 34 to 36 | v2 category search with `page_size=50`, then 50 unencoded, then 24 | 503 HTML, 503 HTML, 200 | Large page sizes or bursts can trigger the "login required" page even without OR filters. |
| 37 to 40 | GreenCart dev server: product, legacy search, two alternatives searches (page size 50, then 24) | 200, 200, 503 HTML, 503 HTML | The block on v2 search looks intermittent. |
| 41 | legacy `/cgi/search.pl` with `tagtype_0=categories ... tag_0=cocoa-and-hazelnuts-spreads&tagtype_1=countries ... tag_1=belgium&json=1` | 503 HTML | Legacy tag criteria blocked too; syntax unconfirmed. |
| 42, 43 | GreenCart dev server `/api/alternatives/3017624010701` (product read, v2 search page size 24), 61 s later | 200, 200 | v2 search JSON again: 5 alternatives. The block depends on timing, not on the URL alone. |

## Website pages read

`/green-score`, `/terms-of-use`, `/data` on world.openfoodfacts.org (copies in `official-docs/`).

## Not tested

* Staging server `world.openfoodfacts.net` and Search-a-licious `search.openfoodfacts.org`: not on this research environment's network allowlist.
* Any write endpoint (not needed for GreenCart v1, and should only be tested on staging).
* Exceeding the rate limits on purpose (not polite).
