# 2. Product lookup by barcode

This is the core call of GreenCart: the user types or scans a barcode, and we fetch the product.

## Endpoint

```
GET https://world.openfoodfacts.org/api/v3.6/product/{barcode}.json?fields=...&cc=be&lc=en
```

The `.json` suffix is optional. The v2 equivalent is `/api/v2/product/{barcode}.json` (older field names, older response shape).

### Query parameters

| Parameter | Meaning |
| --- | --- |
| `fields` | Comma separated list of fields to return. **Always use it** (the docs ask for it to reduce server load; a full product is tens of KB). Dotted paths work, for example `environmental_score_data.adjustments` (verified live). Use `knowledge_panels` to get knowledge panels. |
| `cc` | 2 letter country of the user (for example `be`). Used to localize results such as knowledge panels and the country specific Green-Score. If you leave it out the server guesses from the IP address. |
| `lc` | 2 letter language of the user (for example `nl`, `fr`, `en`). Used for translated text (panel texts, attribute titles, taxonomy names). |
| `product_type` | `food` (default on this server), `beauty`, `petfood`, `product` or `all`. With `all`, a product from a sister database gives a 302 redirect to the right server. |
| `knowledge_panels_included` / `knowledge_panels_excluded` | Comma separated panel ids to keep or drop. (In my test, `knowledge_panels_included=environmental_score,...` returned an empty root panel, so this filter needs more testing. Asking for all panels worked fine.) |
| `activate_knowledge_panels_simplified=1` etc. | Opt in panels, see [04-green-score.md](04-green-score.md). |
| `blame=1` | Adds who last changed each field. Not needed for GreenCart. |

## Barcode handling

From `official-docs/ref-barcode-normalization.md` and `official-docs/tutorials_scanning-barcodes.md`:

* Common formats: EAN-13 (13 digits, most of Europe), EAN-8 (8), UPC-A (12, North America), UPC-E (7), EAN-14 (cases, not consumer products).
* OFF **normalizes** barcodes on the server: codes of 7 digits or less are padded to 8; codes of 9 to 12 digits are padded to 13. A request for `034000470693` returns product `0034000470693`.
* The docs say apps **should not** normalize the barcode themselves, the server does it. It is fine to strip spaces and check that the input contains only digits.
* Optional: verify the GS1 check digit on the client to catch typos in manual entry. Some producers invent invalid barcodes, so treat a failed check as a warning, not a hard block.

## Recommended fields for GreenCart

```
fields=code,product_name,brands,quantity,product_quantity,image_front_small_url,image_front_url,
categories_tags,labels_tags,origins_tags,packagings,packaging_tags,
environmental_score_grade,environmental_score_score,
environmental_score_data.adjustments,environmental_score_data.agribalyse,environmental_score_data.missing,environmental_score_data.status,
nutriscore_grade,nutriscore_score,nutrient_levels,nova_group,
allergens_tags,ingredients_analysis_tags,states_tags,misc_tags
```

Notes:

* `product_quantity` is the numeric quantity in g or ml (a string, for example `"400"`). `quantity` is the text on the pack (`"400 g"`). We need `product_quantity` to weight the basket score.
* `image_front_small_url` gives a 200 px front photo, good for lists.
* `environmental_score_data.agribalyse` contains the CO2 numbers (`co2_total` in kg CO2 eq per kg of product, plus per stage values).
* Do not ask for the whole `environmental_score_data`: it includes about 65 country keys in several maps and is large.

## Response: product found (v3.6)

HTTP **200**. Real example (trimmed) from `samples/product-v3.6-nutella-basic.json`:

```json
{
  "code": "3017624010701",
  "errors": [],
  "product": {
    "product_name": "Nutella",
    "brands": "Ferrero",
    "environmental_score_grade": "d",
    "environmental_score_score": 35,
    "nutriscore_grade": "e",
    "nutriscore_score": 31,
    "packaging_tags": ["en:glass-jar"],
    "quantity": "400.0 g",
    "schema_version": 1004
  },
  "result": { "id": "product_found", "lc_name": "Product found", "name": "Product found" },
  "status": "success",
  "warnings": []
}
```

v3 responses always have this envelope: `status` (`success`, `success_with_warnings`, `success_with_errors`, `failure`), `result`, `errors`, `warnings`, and `product`.

## Response: product not found

The two versions behave differently (both verified live):

| | v2 | v3.6 |
| --- | --- | --- |
| HTTP status | **200** | **404** |
| Body | `{"code":"00000017","status":0,"status_verbose":"no code or invalid code"}` (or `"product not found"`) | `{"status":"failure","result":{"id":"product_not_found",...},"errors":[...]}` |

So in v3.6 code, a 404 is a normal "not found" result, not a crash. Check `result.id === "product_not_found"`.

The scanning tutorial says: do not show an error for a missing product. Show a friendly "Product not found" screen, and optionally invite the user to add it on Open Food Facts.

## Other errors to expect

| Case | What happens | What GreenCart should do |
| --- | --- | --- |
| Too many requests | HTTP 429, or 503 for the global limits | Back off and retry later (see [06](06-rate-limits-polite-use-and-license.md)) |
| Server down or maintenance | 5xx or timeout | Show "Open Food Facts is unavailable, try again", use cached data if we have it |
| Anti scraper block | HTTP 503 with an **HTML** page "Page accessible to users with an Open Food Facts account" | Seen on some search queries, not on product reads. Always check `content-type` before parsing JSON. |
| Network error | fetch throws | Wrap in try/catch, show a connection error |

## Field name differences between versions (verified live)

| Data | v2 and v3.0 | v3.1 and later (v3.6) |
| --- | --- | --- |
| Green-Score grade | `ecoscore_grade` | `environmental_score_grade` |
| Green-Score number | `ecoscore_score` | `environmental_score_score` |
| Green-Score details | `ecoscore_data` | `environmental_score_data` |
| Packaging material score | `ecoscore_material_score` | `environmental_score_material_score` |
| Nutri-Score | `nutriscore_grade`, `nutrition_grades` | same |
| `misc_tags` values | `en:environmental-score-computed` etc. | same (already renamed in both) |

Asking v2 for `environmental_score_grade` returns nothing for that field; asking v3.6 for `ecoscore_grade` also returns nothing. A small helper that reads both names makes the code robust:

```js
const greenGrade = p => p.environmental_score_grade ?? p.ecoscore_grade;
const greenScore = p => p.environmental_score_score ?? p.ecoscore_score;
```

## Several products in one call

The cheatsheet shows a batch read through search:

```
GET /api/v2/search?code=3263859883713,8437011606013,6111069000451&fields=code,product_name
```

This counts as **one search request** (10 per minute limit) instead of several product requests. Useful to refresh a whole basket at once. It returns v2 field names.

## Product images

* URLs come in the product (`image_front_url`, `image_front_small_url`, `image_front_thumb_url`), hosted on `images.openfoodfacts.org`.
* Images are CC BY-SA licensed and need attribution.
* Official score badges (SVG), free to use:
  * Green-Score: `https://static.openfoodfacts.org/images/attributes/dist/green-score-{a-plus|a|b|c|d|e|f|unknown}.svg`
  * Nutri-Score: `https://static.openfoodfacts.org/images/attributes/dist/nutriscore-{a|b|c|d|e|unknown|not-applicable}.svg`
  * Nutri-Score v2 transition logos: `nutriscore-{grade}-new-{en|fr|nl|de|lb}.svg`
