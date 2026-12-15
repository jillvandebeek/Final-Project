# 7. How to build GreenCart with the Open Food Facts API

This file turns the research into a concrete plan. Nothing is built yet.

**GreenCart in one sentence:** users search for a product or enter a barcode, see its Green-Score and Nutri-Score with a plain language explanation (packaging, transport, ingredients), get greener alternatives from the same category, and can build a basket with a total sustainability score.

## 1. Key decisions from the research

| Decision | Choice | Reason |
| --- | --- | --- |
| Product details | `GET /api/v3.6/product/{barcode}` | Current version, new field names, 404 on not found |
| Alternatives | `GET /api/v2/search?categories_tags=...` | Only structured search that exists; v3 has none |
| Name search | `GET /cgi/search.pl?search_terms=...&json=1` (wrapped so we can switch to Search-a-licious later) | Only full text search in the main API |
| Sorting / filtering by Green-Score | **In our own code** | Server sort was not reliable and grade filters were blocked or inexact |
| Field names | Helper that reads `environmental_score_*` and falls back to `ecoscore_*` | v2 and v3.6 use different names |
| Country | `cc=be`, `countries_tags=en:belgium`, read `scores.be` | Transport part of the score depends on the country; OFF recommends explicit `cc`/`lc` for Belgium |
| Explanations | Built from `environmental_score_data.adjustments` and `agribalyse`, our own wording | Smaller and more control than knowledge panels |
| Caching | Yes, everywhere (see section 5) | Rate limits: 15 product / 10 search per minute |
| Write to OFF | Not in v1 | Avoids accounts and authentication |

## 2. Suggested architecture

```
 Browser (HTML/CSS/JS or React)
   │  fetch /api/product/:code, /api/search?q=, /api/alternatives/:code, basket in localStorage
   ▼
 Small backend (Node/Express or Python/Flask)   ← sets the User-Agent, caches, throttles, retries
   │
   ▼
 Open Food Facts  https://world.openfoodfacts.org
```

Why a small backend instead of calling OFF from the browser:

* it sets a proper `User-Agent` (browsers cannot),
* one shared cache (popular products and categories are fetched once),
* one place for throttling and backoff,
* it can reshape OFF's large responses into small, clean objects for the frontend.

A **frontend only** version also works (CORS is open, `X-User-Agent` is allowed, the limits then apply per user). For a simple class project this is acceptable if we cache in `localStorage` and throttle in the browser. The backend is the cleaner design.

## 3. Feature by feature

### 3.1 Barcode lookup

1. Clean input: strip spaces, digits only, 8 to 14 digits. Optional GS1 check digit warning.
2. Cache check (key `product:{code}`).
3. Request:
   ```
   GET /api/v3.6/product/{code}.json?cc=be&lc=en&fields=code,product_name,brands,quantity,product_quantity,
     image_front_small_url,categories_tags,labels_tags,origins_tags,packagings,packaging_tags,
     environmental_score_grade,environmental_score_score,environmental_score_data.adjustments,
     environmental_score_data.agribalyse,environmental_score_data.missing,environmental_score_data.missing_data_warning,
     environmental_score_data.grades,environmental_score_data.scores,
     nutriscore_grade,nutriscore_score,nova_group,allergens_tags,ingredients_analysis_tags,states_tags,misc_tags
   ```
   (`grades` and `scores` hold about 65 countries; to keep it small, pick `scores.be` on the server and drop the rest.)
4. `404` with `result.id = product_not_found` → friendly "not found" screen with a link to add it on OFF.
5. Map to our own model (section 4) and cache.

**Camera scanning (optional extra):** a browser library such as ZXing (`@zxing/browser`) or the native `BarcodeDetector` API where supported. The OFF scanning guide recommends clear viewfinder, torch button, vibration or beep feedback and always a **"type barcode manually"** fallback.

### 3.2 Name search

1. Only on submit (Enter / button). No search as you type.
2. Cache key `search:{normalized query}`.
3. `GET /cgi/search.pl?search_terms={q}&search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,brands,ecoscore_grade,nutriscore_grade,image_front_small_url`
4. Show a result list; clicking a result calls the barcode lookup.
5. Optional: add `&tagtype_0=countries&tag_contains_0=contains&tag_0=belgium` to prefer Belgian products (legacy syntax; test before relying on it).

### 3.3 Score display

* Green-Score badge (`green-score-{grade}.svg`) and number, Nutri-Score badge.
* "Unknown" badge plus the reason from `states_tags` when there is no score (see [04](04-green-score.md)).
* Experimental disclaimer shown once (Belgium is outside France).

### 3.4 "Why this score" explanation

Use the mapping table in [04-green-score.md](04-green-score.md). Structure:

1. **Category baseline:** "{name_en}: average impact {LCA grade} ({agribalyse.score}/100)."
2. **Ingredients and farming:** biggest CO2 stage (usually agriculture) and the label bonus.
3. **Transport and origins:** origins adjustment, with "unknown origin" warning.
4. **Packaging:** materials from `packagings`, packaging malus, recyclability.
5. **Biodiversity:** palm oil malus if any.
6. **Total:** "{baseline} {+/- adjustments} = {score} → {grade}."
7. **CO2 fact:** `co2_total` per kg → per pack using `product_quantity` (for example "about 3.6 kg CO2e for this 400 g jar").

Each part gets a 👍 / 👎 / ❔ icon based on its value (positive, negative, unknown).

### 3.5 Greener alternatives

See the recipe in [03-search-categories-and-alternatives.md](03-search-categories-and-alternatives.md):

1. Pick the most specific useful `en:` category.
2. `GET /api/v2/search?categories_tags={cat}&countries_tags=en:belgium&page_size=50&fields=code,product_name,brands,ecoscore_grade,ecoscore_score,nutriscore_grade,image_front_small_url,product_quantity,labels_tags`
3. Filter (has score, not the same product, better score), sort (Green-Score, then Nutri-Score), take top 3 to 5.
4. If fewer than 3 results: drop the country filter, then go one category up (taxonomy parents).
5. Cache by `alt:{cat}:{country}` for 24 hours.
6. Show what is better: "+26 points, organic and fair trade labels".

### 3.6 Basket and total sustainability score

The API has no basket feature; this is our own logic. Store the basket in `localStorage` (or a small database if there are user accounts): `[{code, quantity}]`.

**Suggested scoring method:**

* For each item: weight `w = product_quantity (g or ml) × number of units`. If `product_quantity` is missing, use `w = 1 unit` with a default weight (for example 500 g) and flag it.
* **Basket Green-Score** = weighted average of item scores: `Σ (score × w) / Σ w`, only over items **with** a score.
* Convert back to a grade with the official thresholds (90 / 75 / 60 / 45 / 30 / 15).
* **Coverage:** show "score based on 7 of 9 products" for items without a score.
* **Basket CO2:** `Σ co2_total (kg per kg) × w (kg)` → "about 12 kg CO2e" with a comparison (OFF uses "km by petrol car": Nutella's 911 g per 100 g equals 4.7 km, so roughly 0.19 kg CO2e per km).
* **Biggest impact item** and **best swap**: the item whose replacement by its top alternative would raise the basket score most.
* Optional: basket Nutri-Score average as a second number.

Why weighted: a 1 kg bag of rice should count more than a 50 g spice jar. Explain the method in an "About the scores" page (good for the project report too).

**Refreshing:** one batch call `GET /api/v2/search?code=a,b,c,...&fields=...` refreshes the whole basket in one search request (v2 names).

## 4. Our internal product model

Normalize OFF data once, so the frontend never deals with version differences:

```js
{
  code: "3017624010701",
  name: "Nutella",
  brand: "Ferrero",
  quantityText: "400 g",
  quantityGrams: 400,              // from product_quantity
  image: "https://images.openfoodfacts.org/...front_en.100.200.jpg",
  categories: ["en:hazelnut-spreads", ...],
  labels: ["en:no-gluten"],
  green: {
    grade: "d",                    // environmental_score_grade ?? ecoscore_grade; null if unknown
    score: 35,
    countryScore: 35,              // scores.be if present
    baseline: { score: 42, category: "Chocolate spread with hazelnuts", co2PerKg: 9.11,
                co2Stages: { agriculture: 8.05, processing: 0.261, packaging: 0.49, transportation: 0.295, distribution: 0.0209 } },
    adjustments: { labels: 0, origins: -5, packaging: -2, threatenedSpecies: 0 },
    warnings: ["origins_are_100_percent_unknown", "unscored_shape", "no_label"],
    missing: ["labels", "origins", "packagings"],
    estimated: true                // missing_data_warning === 1
  },
  nutri: { grade: "e", score: 31 },
  nova: null,
  allergens: ["en:nuts", ...],
  packaging: [{ material: "en:glass", shape: "en:jar" }],
  offUrl: "https://world.openfoodfacts.org/product/3017624010701"
}
```

## 5. Caching and throttling plan

| Data | Cache key | Time to live |
| --- | --- | --- |
| Product | `product:{code}` | 24 h |
| Not found | `product:{code}` (null) | 3 h |
| Name search | `search:{query}` | 24 h |
| Alternatives | `alt:{category}:{country}` | 24 h |
| Taxonomy parents | `tax:{category}` | 7 days (or bundle `categories.json`) |

Throttle: token bucket of 12 product reads and 8 searches per minute (backend), with a queue. Backoff on 429 / 5xx: 2 s, 4 s, 8 s plus jitter, max 3 tries. HTML 503 "login required" page: do not retry, report "search temporarily unavailable".

For a class project, an in memory cache (a `Map` with timestamps) or a JSON file is enough. A demo dataset of cached responses also lets the app work offline during the presentation.

## 6. Edge cases to handle

* Product not found (v3.6: 404).
* Product found but no Green-Score / Nutri-Score (`unknown`, `not-applicable`, null). Show the reason.
* Score computed with missing data → mark as "estimate".
* Missing `product_quantity` → default weight in the basket and a flag.
* Weird categories (`de:Other`, `fr:...`) → skip when picking the alternatives category.
* Duplicated products (same product, several barcodes, as in the search results: several "Nutella" entries) → deduplicate alternatives by name and brand.
* Products not sold in Belgium → country filter, with fallback.
* Rate limit or server errors → cached data, friendly message.
* Non food barcode (cosmetics) → OFF answers not found; optionally mention Open Beauty Facts.

## 7. Suggested build order

1. Backend helper `offFetch(url)` with User-Agent, cache, throttle, backoff, JSON check.
2. Barcode lookup + normalized product model + score badges.
3. Explanation panel.
4. Alternatives.
5. Basket with weighted score, coverage and CO2.
6. Name search.
7. Extras: camera scanning, preferences (vegan, nut free) with product attributes, Dutch/French language (`lc=nl`/`fr`).

## 8. Open points to check when building

* Search-a-licious (`search.openfoodfacts.org`) for name search and autocomplete: read its `/docs` and test it (it was not reachable from this research environment).
* Whether `knowledge_panels_included` works with other panel ids (my filtered request returned an empty panel list).
* The exact A+ grade value in the API (`a+` vs `a-plus`).
* Whether the JavaScript SDK (`openfoodfacts-js`) supports v3.6; otherwise plain `fetch` is fine.
* Fill in the OFF API usage form and put a real contact email in the User-Agent.

## 9. Test barcodes

| Barcode | Product | Use |
| --- | --- | --- |
| 3017624010701 | Nutella 400 g (Ferrero) | Green-Score D (35), Nutri-Score E, full breakdown |
| 5400141101607 | Bio-Time organic hazelnut spread 400 g | Green-Score B (61), +20 label bonus, Nutri-Score unknown |
| 5400164164009 | Oxfam Choco nut 400 g | Green-Score C (50), Belgian alternative |
| 5410018797420 | Kwatta fondant 600 g | Belgian product, Green-Score D |
| 3274080005003 | Example product from the docs (staging example) | General testing |
| 0000000000017 | (invalid) | "Not found" handling |
