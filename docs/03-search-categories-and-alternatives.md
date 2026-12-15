# 3. Search, categories and finding greener alternatives

GreenCart needs search for two things:

1. **Product search** when the user types a name instead of a barcode.
2. **Greener alternatives**: other products in the same category with a better Green-Score.

Search is the weakest and most restricted part of the OFF API, so this file matters most for the design.

## Overview of the options

| Option | Endpoint | Full text? | Status | Use in GreenCart |
| --- | --- | --- | --- | --- |
| Structured search v2 | `GET /api/v2/search` | **No**, filters only | Supported (v2 deprecated, but no v3 replacement yet) | **Alternatives** (filter by category) |
| Legacy search v1 | `GET /cgi/search.pl?search_terms=...&json=1` | **Yes** | Legacy, "not recommended for new integrations", but it is the only working full text search in the main API | **Name search**, sparingly |
| Search-a-licious | `https://search.openfoodfacts.org` (API docs at `/docs`) | Yes, Elasticsearch based | New, being rolled out | Future option for name search and autocomplete. Not tested (host was not on this session's network allowlist). |
| Taxonomy suggestions | `GET /api/v3/taxonomy_suggestions?tagtype=categories&string=...` | Prefix match on taxonomy names | Current | Category picker / autocomplete |
| Data export | https://world.openfoodfacts.org/data | n/a | Current | If we ever need a lot of products (more than a few hundred) |

All search endpoints share the **10 requests per minute per IP** limit. The docs say explicitly: **do not use search for search as you type**, you will be blocked very quickly. So a name search must run only when the user presses Enter / Search, and results must be cached.

## Structured search: `/api/v2/search`

```
GET https://world.openfoodfacts.org/api/v2/search
    ?categories_tags=en:hazelnut-spreads
    &countries_tags=en:belgium
    &fields=code,product_name,brands,ecoscore_grade,ecoscore_score,nutriscore_grade,image_front_small_url,product_quantity
    &page_size=24
    &page=1
```

### Filters

* Any `*_tags` field can be a filter: `categories_tags`, `labels_tags`, `countries_tags`, `brands_tags`, `allergens_tags`, `additives_tags`, `nutrition_grades_tags`, `origins_tags`, `packaging_tags`, `stores_tags`, `states_tags`, `traces_tags`, ...
* Use the canonical tag id with a language prefix, for example `en:hazelnut-spreads`, `en:organic`, `en:belgium`. A language suffix on the parameter lets you use names in that language: `categories_tags_en=Orange Juice`, `categories_tags_fr=...`.
* Documented syntax:
  * comma = AND: `labels_tags=en:organic,en:fair-trade`
  * pipe = OR: `labels_tags=en:organic|en:fair-trade`
  * minus = NOT: `labels_tags=en:organic,en:-fair-trade`
* Nutrient conditions: `sugars_100g<10`, `salt_100g<0.5`, `energy-kj_100g<200` (URL encode `<` as `%3C`).

### Important live findings (15 Dec 2026)

These are **not** in the docs, I found them by testing (details in [08-live-test-log.md](08-live-test-log.md)):

1. **OR queries with a pipe (`a|b`) were blocked for anonymous users.** The server answered HTTP 503 with an HTML page: *"Due to heavy abuse by LLMs and scrapers, this page is only accessible to logged-in users with an Open Food Facts account."* This happened for `nutrition_grades_tags=a|b|c` and for `ecoscore_tags=a|b`.
2. `ecoscore_tags=b` (a single value) was also blocked the same way. Filtering on the Green-Score tag through the main search is therefore not dependable.
3. `environmental_score_tags=b` returned JSON, but the results mixed grade b and c products, so it is not an exact filter either.
4. Simple filters worked fine: category only, category + country, category + label, category + single Nutri-Score grade.
5. **v2 search returns the old field names** (`ecoscore_grade`, `ecoscore_score`, `ecoscore_data`). Asking for `environmental_score_grade` returns nothing.
6. `sort_by=environmental_score_score` changed the order (better scores came first) but the order was **not strictly sorted** by the returned score or by the Belgian score. `sort_by=ecoscore_score` (the value listed in the spec) did not seem to sort by score at all. **Conclusion: sort on our side.**
7. Responses came back in about 0.7 seconds.

**Design rule for GreenCart:** keep search queries simple (category, optionally country), download one page of 24 to 50 products, then filter and sort by Green-Score **in our own code**. Never build OR queries or exotic filters, and always check that the response is JSON before parsing.

### Sorting (`sort_by`) per the spec

`product_name`, `last_modified_t`, `scans_n`, `unique_scans_n`, `created_t`, `completeness`, `popularity_key`, `nutriscore_score`, `nova_score`, `nothing`, `ecoscore_score` (and in practice `environmental_score_score`). Default without `sort_by`: popularity (for food).

### Pagination

* `page` (starts at 1) and `page_size` (default 24).
* The response has `count` (total matches), `page`, `page_size`, `page_count` (**number of products on this page**, not the number of pages, a known trap) and `skip`.
* Total pages = `Math.floor((count - 1) / page_size) + 1`.

### Response

```json
{
  "count": 334,
  "page": 1,
  "page_count": 5,
  "page_size": 5,
  "skip": 0,
  "products": [
    { "code": "5400141101607", "brands": "Bio-Time", "product_name": "Pâte à tartiner aux noisettes",
      "ecoscore_grade": "b", "ecoscore_score": 61, "nutriscore_grade": "unknown", "quantity": "400 g" }
  ]
}
```

Real samples: `samples/search-v2-category-and-country.json`, `samples/search-v2-sort-by-environmental-score.json`.

## Full text name search: `/cgi/search.pl`

```
GET https://world.openfoodfacts.org/cgi/search.pl
    ?search_terms=hazelnut%20spread
    &search_simple=1
    &action=process
    &json=1
    &page_size=10
    &fields=code,product_name,brands,ecoscore_grade,nutriscore_grade,image_front_small_url
```

* `json=1` is required, otherwise you get an HTML page (and fetching HTML counts as scraping).
* Tested live: 200 OK, `count: 1440`, results sorted by popularity (Nutella first). Returns v2 field names.
* The legacy search also supports tag criteria (`tagtype_0=categories&tag_contains_0=contains&tag_0=breakfast_cereals`) and `additives=without`, `ingredients_from_palm_oil=without`, as shown in the cereals tutorial.
* Counts against the 10 per minute search limit.

When Search-a-licious is fully available it is the better choice for name search; GreenCart should wrap search in one function so we can swap the backend later.

## Categories

OFF categories are a **taxonomy** (a tree). A product has many categories, from general to specific, in `categories_tags`:

```json
"categories_tags": [
  "en:breakfasts", "en:spreads", "en:sweet-spreads", "fr:pates-a-tartiner",
  "en:hazelnut-spreads", "en:chocolate-spreads", "en:cocoa-and-hazelnuts-spreads", "de:Other"
]
```

Things to know:

* The list mostly goes from general to specific, but it is **not guaranteed to be ordered**, and it can contain odd tags from other languages (`fr:pates-a-tartiner`, `de:Other`) that are not in the English taxonomy.
* Since v3.6 the `categories_hierarchy` field is gone; `categories_tags` holds the canonical tags plus their parents.
* The Green-Score is calculated from the **most specific category that has Agribalyse data**. The matching Agribalyse entry is in `environmental_score_data.agribalyse` (`agribalyse_food_code`, `name_en`). For Nutella: code `31032`, "Chocolate spread with hazelnuts".

### Picking the category for "alternatives"

Best approach for GreenCart:

1. Take the product's `categories_tags`.
2. Drop tags that are not `en:` or that look like noise (`de:Other`), and drop very general ones (`en:plant-based-foods-and-beverages`, `en:beverages`, `en:breakfasts`, `en:snacks`, ...).
3. Prefer the **most specific** remaining category, which is usually the last `en:` one. If a search with it returns too few products (for example fewer than 5 with a known Green-Score), retry one level up.
4. To know the parent of a category, use the taxonomy API (one request, cacheable for a long time):

```
GET /api/v2/taxonomy?tagtype=categories&tags=en:hazelnut-spreads&fields=name,parents,children&lc=en
```

Response (verified):

```json
{"en:hazelnut-spreads":{"children":["en:cocoa-and-hazelnuts-spreads"],"name":{"en":"Hazelnut spreads"},"parents":["en:sweet-spreads","fr:pates-a-tartiner"]}}
```

Alternatively, download the whole category taxonomy once (`https://static.openfoodfacts.org/data/taxonomies/categories.json`) and bundle it with the app. That avoids API calls completely for category logic.

### Category autocomplete

```
GET /api/v3/taxonomy_suggestions?tagtype=categories&string=hazelnut&lc=en
```

Returns `{"status":"success","suggestions":["Hazelnut butters", ..., "Hazelnut spreads", ...]}`. The legacy `/cgi/suggest.pl?tagtype=categories&term=hazelnut` returns the same list as a plain array. Useful for a "browse by category" feature. Do not call it on every keystroke; debounce and cache.

## Recipe: greener alternatives

Given a scanned product `P`:

1. Pick a category `C` from `P.categories_tags` (steps above).
2. One search request:
   ```
   /api/v2/search?categories_tags={C}&countries_tags=en:belgium&page_size=50
     &fields=code,product_name,brands,ecoscore_grade,ecoscore_score,nutriscore_grade,image_front_small_url,product_quantity,labels_tags
   ```
   The country filter keeps results to products sold where the user shops. Drop it if too few results.
3. In our code:
   * keep products with a numeric `ecoscore_score`,
   * drop `P` itself (same `code`),
   * keep products with `ecoscore_score > P.score` (or a better grade),
   * sort by Green-Score descending, then by Nutri-Score as a tie breaker (so we do not suggest a greener but much less healthy product),
   * show the top 3 to 5.
4. Cache the result per category and country for at least 24 hours. Many users scan the same kinds of products, so this saves a lot of search calls.

Example from the live data: Nutella (Green-Score D, 35) in `en:hazelnut-spreads` with Belgium filter gave Bio-Time organic hazelnut spread (B, 61), Oxfam Choco nut (C, 50) and others.

## Bulk alternative: the data export

If GreenCart ever needs alternatives across many categories at once (for example precomputing "best in category" lists), the docs ask us to use the exports instead of the API:

* JSONL (all products, same as MongoDB): `https://static.openfoodfacts.org/data/openfoodfacts-products.jsonl.gz`
* CSV: `https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz` (about 0.9 GB compressed, 9 GB uncompressed)
* Parquet (simplified) on Hugging Face: `openfoodfacts/product-database`
* Daily deltas for 14 days: `https://static.openfoodfacts.org/data/delta/index.txt`

For a student project, a filtered subset (for example Belgian products with a Green-Score) prepared once from the Parquet file could be a neat offline "alternatives" table. This is optional.
