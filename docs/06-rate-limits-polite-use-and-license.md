# 6. Rate limits, polite use and license

Sources: the "Rate limits", "Authentication" and "Before you start" sections of the docs index, `official-docs/tutorials_license-be-on-the-legal-side.md`, `official-docs/tutorials_creating-a-local-cache-of-open-food-facts-data.md`, `official-docs/off_terms-of-use.md`, `official-docs/off_data.md`, plus live tests.

## Rate limits (official)

| Request type | Limit |
| --- | --- |
| Product reads: `GET /api/v*/product/...` (and product pages on the website) | **15 requests per minute per IP** |
| Search: `GET /api/v*/search` and `GET /cgi/search.pl` | **10 requests per minute per IP** |
| Product writes | No limit |
| Global (all users together) | Extra limits; when hit, the server returns **HTTP 503** |

* If the requests come straight from users' devices (browser or mobile app), the limits apply **per user**, since each user has their own IP. If all requests go through **our own server**, the limits apply to **our server's IP for all users together**. Then caching becomes essential.
* Exceeding the limits can lead to an **IP ban**. You can email reuse@openfoodfacts.org to explain and ask for the ban to be lifted.
* **Do not use search for search as you type.** You would be blocked very quickly.
* More than a few hundred products? **Download the data** instead (CSV, JSONL, Parquet, MongoDB dump at https://world.openfoodfacts.org/data).
* The live responses had **no rate limit headers** (`X-RateLimit-*`), so we cannot read our remaining budget. We have to count requests ourselves. `Retry-After` is in the CORS exposed headers list, so it may appear on 429 or 503 responses.

### Anti scraper restriction (not in the API docs, found live)

Some search requests (OR queries with `|`, and filtering on `ecoscore_tags`) got **HTTP 503 with an HTML page**: *"Due to heavy abuse by LLMs and scrapers, this page is only accessible to logged-in users with an Open Food Facts account."* Simple searches and product reads were not affected. Practical rules:

* keep queries simple and standard,
* check `content-type: application/json` before calling `response.json()`,
* treat this case as "search unavailable", not as a crash,
* do not retry it in a loop.

## Polite use checklist for GreenCart

1. **Custom User-Agent** on every request: `GreenCart/1.0 (contact email)`. From a browser use `X-User-Agent`, or go through our backend.
2. **Always use `fields=`** to ask only for what we need.
3. **Cache results**, because product data changes slowly:
   * product by barcode: 24 hours (or up to 7 days for the basket view),
   * search results per category and country: 24 hours,
   * taxonomy (category parents, suggestions): 7 days or bundle the file,
   * a "not found" result: a few hours (the product might get added).
4. **Client side throttle**: a small queue that allows at most about 10 product reads and 6 searches per minute (below the limits, leaves room for retries).
5. **No search as you type.** Search only on submit; debounce category autocomplete (300 ms or more) and cache it.
6. **Batch** the basket refresh: one `search?code=a,b,c` call instead of N product calls.
7. **Retry with exponential backoff** on network errors, timeouts, 429 and 5xx: wait a few seconds, double the delay each time, add random jitter, stop after about 3 tries. Never retry other 4xx errors.
8. **Use staging** (`world.openfoodfacts.net`, basic auth `off:off`) for anything that writes. GreenCart v1 does not write.
9. **Fill in the API usage form** (link on the docs index page) before launch.
10. Optional: tell OFF about the app (reuse@openfoodfacts.org); they like to showcase reuses.

### Request budget example

A user session: scan 5 products (5 product reads), open alternatives for 3 of them (3 searches), view basket (1 batch search). That is 9 requests, well under the limits per user. With a shared backend for, say, 30 simultaneous users, caching popular products and categories is what keeps us below 15 and 10 per minute.

## License and attribution

| Part | License |
| --- | --- |
| The database | **Open Database License (ODbL) 1.0** |
| Individual contents (facts about a product) | **Database Contents License (DbCL) 1.0** |
| Product images | **Creative Commons Attribution ShareAlike (CC BY-SA) 3.0** |

What this means for GreenCart:

* **Attribution is required.** Mention the license and credit Open Food Facts with a link to https://openfoodfacts.org (or https://world.openfoodfacts.org), or to the **product page** when showing data about a specific product: `https://world.openfoodfacts.org/product/{code}`. Example footer: *"Product data from Open Food Facts (openfoodfacts.org), available under the Open Database License. Images CC BY-SA."*
* **Share alike:** if we build a derived database (for example a cache or a "best in category" table), it must be shared under the same license. The cache tutorial adds: **do not mix OFF data with other product databases**, and share any corrections back to OFF.
* Images may contain logos and designs owned by third parties (trademarks). Showing a small front photo of the product is normal practice; do not use product images as our own branding.
* **No guarantee of accuracy.** The data can be wrong or incomplete and must not be used for medical purposes. GreenCart should show a short disclaimer, especially next to allergen information.
* OFF keeps a "non compliance" list of apps that do not attribute properly: https://wiki.openfoodfacts.org/ODBL_non-compliance

## Disclaimers GreenCart should show

1. Data source and license (see above).
2. Green-Score is experimental and was designed for France (required by the Green-Score tutorial for users outside France, so for Belgium).
3. Data is crowdsourced and may be incomplete or wrong.
4. When a score was computed with missing data: "estimate".
