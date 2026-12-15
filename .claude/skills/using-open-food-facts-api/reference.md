# Open Food Facts reference for GreenCart

Distilled from docs 02, 03, 04, 05 and 07. Check those files when in doubt.

## Contents
1. Product lookup request
2. Search requests
3. Taxonomy
4. Field map (v3.6 and v2)
5. Error and edge cases
6. Badges

## 1. Product lookup request

```
GET /api/v3.6/product/{code}.json?cc=be&lc=en&fields=code,product_name,brands,quantity,product_quantity,
  image_front_small_url,categories_tags,labels_tags,origins_tags,packagings,packaging_tags,
  environmental_score_grade,environmental_score_score,environmental_score_data.adjustments,
  environmental_score_data.agribalyse,environmental_score_data.missing,environmental_score_data.missing_data_warning,
  environmental_score_data.grades,environmental_score_data.scores,
  nutriscore_grade,nutriscore_score,nova_group,allergens_tags,ingredients_analysis_tags,states_tags,misc_tags
```

Barcode input: strip spaces, digits only, 8 to 14 digits. The server normalises barcodes.
`grades` and `scores` hold about 65 countries: keep `be` (and `world`) and drop the rest on the server.

## 2. Search requests

Alternatives (structured search, v2 names):
```
GET /api/v2/search?categories_tags={cat}&countries_tags=en:belgium&page_size=50
  &fields=code,product_name,brands,ecoscore_grade,ecoscore_score,nutriscore_grade,image_front_small_url,product_quantity,labels_tags
```

Name search (legacy full text, on submit only):
```
GET /cgi/search.pl?search_terms={q}&search_simple=1&action=process&json=1&page_size=20
  &fields=code,product_name,brands,ecoscore_grade,nutriscore_grade,image_front_small_url
```

Basket refresh: `GET /api/v2/search?code=a,b,c&fields=...`
Single value filters work (`nutrition_grades_tags=a`); OR with `|` was blocked.

## 3. Taxonomy

```
GET /api/v2/taxonomy?tagtype=categories&tags=en:hazelnut-spreads&fields=name,parents,children&lc=en
```
Or bundle `https://static.openfoodfacts.org/data/taxonomies/categories.json`.
Autocomplete (debounced, cached): `GET /api/v3/taxonomy_suggestions?tagtype=categories&string=hazelnut&lc=en`.

## 4. Field map

| Meaning | v3.6 | v2 |
| --- | --- | --- |
| Green-Score grade | `environmental_score_grade` | `ecoscore_grade` |
| Green-Score score | `environmental_score_score` | `ecoscore_score` |
| Breakdown | `environmental_score_data` | `ecoscore_data` |
| Nutri-Score | `nutriscore_grade`, `nutriscore_score` | same (`nutrition_grades` older) |
| Processing | `nova_group` | same |
| Allergens | `allergens_tags` | same |
| Palm oil, vegan | `ingredients_analysis_tags` | same |
| Data states | `states_tags`, `misc_tags` | same |

Breakdown parts: `agribalyse` (`score`, `name_en`, `co2_total` kg CO2e per kg, `co2_agriculture`, `co2_processing`, `co2_packaging`, `co2_transportation`, `co2_distribution`, `co2_consumption`), `adjustments.production_system` (`value`, `labels`, `warning`), `adjustments.origins_of_ingredients` (`value`, `warning`), `adjustments.packaging` (`value` is the malus, `score` is 0 to 100, `packagings`, `warning`), `adjustments.threatened_species` (`value`, `ingredient`), `missing`, `missing_data_warning`.

Grade values: `a+` or `a-plus` (accept both), `a` to `f`. `unknown`, `not-applicable`, missing or null mean no score.

## 5. Error and edge cases

| Case | Signal | Handling |
| --- | --- | --- |
| Not found | v3.6 HTTP 404 `product_not_found` | Friendly screen, link to add on OFF, cache null 3 h |
| No score | grade unknown or missing | Grey badge plus reason from `states_tags` |
| Estimate | `missing_data_warning == 1` | Label "estimate" |
| Anti scraper | HTTP 503 HTML | No retry, "search temporarily unavailable" |
| Rate limited | 429 or 503 JSON | Backoff, serve cache |
| Noise categories | `de:Other`, non `en:` | Skip for alternatives |
| Duplicates | same name and brand | Deduplicate |

## 6. Badges

* `https://static.openfoodfacts.org/images/attributes/dist/green-score-{a-plus|a|b|c|d|e|f|unknown}.svg`
* `https://static.openfoodfacts.org/images/attributes/dist/nutriscore-{a|b|c|d|e|unknown|not-applicable}.svg`
