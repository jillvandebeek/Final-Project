# Reference: API CheatSheet[#](#reference-api-cheatsheet "Permanent link")

This reference cheatsheet gives you a quick reminder to send requests to the OFF API.

If you are new to API usage you might look at the [tutorial](../tutorial-off-api/).
Also, refer to the [API reference documentation](../ref-v2/) for complete information.

## Add/Edit an Existing Product[#](#addedit-an-existing-product "Permanent link")

### Indicate the absence of nutrition facts[#](#indicate-the-absence-of-nutrition-facts "Permanent link")

```
no_nutrition_data=on (indicates if the nutrition facts are not indicated on the food label)
```

### Add nutrition facts values, units and base[#](#add-nutrition-facts-values-units-and-base "Permanent link")

```
nutrition_data_per=100g

OR

nutrition_data_per=serving
serving_size=38g
```

```
nutriment_energy=450
nutriment_energy_unit=kJ
```

### Adding values to a field that is already filled[#](#adding-values-to-a-field-that-is-already-filled "Permanent link")

> You just have to prefix `add_` before the name of the field

```
add_categories
add_labels
add_brands
```

### Adding nutrition facts for the prepared product[#](#adding-nutrition-facts-for-the-prepared-product "Permanent link")

You can send prepared nutritional values

* nutriment\_energy-kj (regular)
* nutriment\_energy-kj\_prepared (prepared)

## Read Product Data[#](#read-product-data "Permanent link")

### Get product with blame information[#](#get-product-with-blame-information "Permanent link")

To get information about who last modified each field of a product, add the `blame` parameter:

```
https://world.openfoodfacts.org/api/v2/product/3017620422003.json?blame=1
```

This returns additional `blame` information showing:

* `userid`: Who last modified each field
* `t`: Timestamp of the modification
* `rev`: Revision number
* `value`: Current value of the field

### Limit response fields[#](#limit-response-fields "Permanent link")

Use the `fields` parameter to get only specific product data:

```
https://world.openfoodfacts.org/api/v2/product/3017620422003.json?fields=product_name,brands,nutriments
```

## Search for Products[#](#search-for-products "Permanent link")

### Structured (filter-based) search — API v2[#](#structured-filter-based-search-api-v2 "Permanent link")

Structured search by tags, nutrients, categories, brands, and other fields is available via the `/api/v2/search` endpoint:

* [Reference documentation for v2 search API](https://openfoodfacts.github.io/documentation/docs/Product-Opener/v2/search/get-search/)

> **Note:** `/api/v3/search` is not yet implemented.

### Full-text / plain-text search[#](#full-text-plain-text-search "Permanent link")

**Full-text search is not available in the v2 or v3 server-side API.**

For full-text search, we are building [Search-a-licious](https://search.openfoodfacts.org/), which will be deployed at [search.openfoodfacts.org](https://search.openfoodfacts.org/). Search-a-licious will have a dedicated API: [Search-a-licious API documentation](https://search.openfoodfacts.org/docs).

The legacy v1 search endpoint (`/cgi/search.pl`) supports keyword search but is not recommended for new integrations.

## Get suggestions for fields[#](#get-suggestions-for-fields "Permanent link")

### New solution: Search-a-licious (has all actually used values)[#](#new-solution-search-a-licious-has-all-actually-used-values "Permanent link")

Get brands, categories, labels… suggestions using the [Search-a-licious API](https://search.openfoodfacts.org/docs).
You can also use the classic suggest.pl route

### Legacy solution: suggest.pl (has all taxonomized values, and only taxonomized values)[#](#legacy-solution-suggestpl-has-all-taxonomized-values-and-only-taxonomized-values "Permanent link")

* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=emb\_codes&term=FR
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=categories&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=labels&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=ingredients&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=packaging\_shapes&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=packaging\_materials&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=packaging\_shapes&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=languages&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=stores&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=brands&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=countries&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=traces&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=origins&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=states&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=nutrients&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=additives&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=allergens&term=f
* https://world.openfoodfacts.org/cgi/suggest.pl?tagtype=minerals&term=f

### Get data for a list of products[#](#get-data-for-a-list-of-products "Permanent link")

You can use comma to separate multiple values of a query parameter. This allows you to make bulk requests. The product result can also be limited to specified data using `fields`.

```
https://world.openfoodfacts.org/api/v2/search?code=3263859883713,8437011606013,6111069000451&fields=code,product_name
```

## Get taxonomy-based suggestions (v3 API)[#](#get-taxonomy-based-suggestions-v3-api "Permanent link")

The v3 API provides suggestions based on taxonomy fields such as synonyms, categories, and packaging shapes.

### Reference documentation:[#](#reference-documentation "Permanent link")

https://openfoodfacts.github.io/documentation/docs/Product-Opener/v3/taxonomy/get-api-v3-taxonomy\_suggestions-taxonomy/

### Example requests:[#](#example-requests "Permanent link")

Get suggestions from synonyms

```
https://world.openfoodfacts.org/api/v3/taxonomy_suggestions?tagtype=labels&lc=fr&string=f&get_synonyms=1
```

Get suggestions for a specific category

```
https://world.openfoodfacts.org/api/v3/taxonomy_suggestions?tagtype=categories&string=organic
```

Get suggestions based on packaging shape

```
https://world.openfoodfacts.org/api/v3/taxonomy_suggestions?tagtype=packaging_materials&shape=box
```

## Get partial taxonomy entries (v2 API)[#](#get-partial-taxonomy-entries-v2-api "Permanent link")

Use `/api/v2/taxonomy` when you want selected taxonomy entries only (instead of downloading a full taxonomy).

### Common parameters[#](#common-parameters "Permanent link")

* `tagtype`: taxonomy to query (`categories`, `labels`, `ingredients`, etc.)
* `tags`: comma-separated list of taxonomy tags/ids
* `fields`: comma-separated list of fields to return (for example: `name,description,children,parents,wikidata`)
* `include_children=1`: include children entries in the response
* `include_parents=1`: include parent entries in the response
* `include_root_entries=1`: include root taxonomy entries in the response
* `lc`: language(s), comma-separated (for example: `en,fr`)
* `cc`: optional country context

### Example requests[#](#example-requests_1 "Permanent link")

```
https://world.openfoodfacts.org/api/v2/taxonomy?tagtype=labels&tags=en:organic,en:fair-trade&fields=name,description,children&include_children=1&lc=en,fr
```

```
https://world.openfoodfacts.org/api/v2/taxonomy?tagtype=categories&tags=en:carrot-juices&fields=name,parents,children,wikidata,auth_url&lc=en,fr&cc=fr
```