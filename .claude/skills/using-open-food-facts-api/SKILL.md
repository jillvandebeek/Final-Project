---
name: using-open-food-facts-api
description: "Gives the verified facts for calling the Open Food Facts API from GreenCart: v3.6 product lookup, v2 and legacy search, field names in both versions, rate limits, User-Agent, error shapes and test barcodes. Use whenever code, specs or tests touch Open Food Facts endpoints, fields or responses."
---
# Using the Open Food Facts API

Source of truth: `docs/01` to `docs/08`. Never invent endpoints or fields; if a fact is missing, say so. Full field list and request templates: [reference.md](reference.md).

## The essentials

* Host: `https://world.openfoodfacts.org`. No key for reading.
* Custom `User-Agent: GreenCart/<version> (<project contact>)` on every server call. From a browser only `X-User-Agent` is possible, so calls go through our Netlify Function.
* Product: `GET /api/v3.6/product/{code}.json?fields=...&cc=be&lc=en`. Not found is HTTP 404 with `result.id = product_not_found` (v2 answers 200 with `status: 0`).
* Search: only `GET /api/v2/search` (filters, `ecoscore_*` names) and legacy `GET /cgi/search.pl?search_terms=...&search_simple=1&action=process&json=1`. No search in v3.
* Always pass `fields=`; dotted paths like `environmental_score_data.adjustments` work.
* v3.6 returns `environmental_score_*`; v2 returns `ecoscore_*`. Read both: `p.environmental_score_grade ?? p.ecoscore_grade`.

## Limits and polite use

* 15 product reads and 10 searches per minute per IP. Through our backend this is shared by all users, so cache.
* No search as you type. Search on submit only.
* Keep queries simple: OR filters (`a|b`) and `ecoscore_tags` filters returned HTTP 503 HTML "login required" for anonymous users. Filter and sort by Green-Score in our code.
* Check `content-type` is JSON before parsing. HTML 503: do not retry, show "search temporarily unavailable".
* Retry only network errors, 429 and 5xx: 2 s, 4 s, 8 s plus jitter, at most 3 tries.
* Batch basket refresh: `GET /api/v2/search?code=a,b,c&fields=...`.

## Test barcodes (doc 07 section 9)

| Barcode | Product | Expect |
| --- | --- | --- |
| 3017624010701 | Nutella 400 g | Green-Score D (35), Nutri-Score E |
| 5400141101607 | Bio-Time organic hazelnut spread | Green-Score B (61), +20 labels |
| 5400164164009 | Oxfam Choco nut | Green-Score C (50) |
| 0000000000017 | invalid | not found |

Fixtures: `docs/samples/*.json`.

---
Used by: Sven (sustainability-analyst), Nora (nutrition-expert), Ada (solution-architect), Felix (off-data-engineer), Quinn (qa-engineer), Sam (security-engineer).
