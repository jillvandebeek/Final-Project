# 5. Nutri-Score and other health data

Sources: `official-docs/tutorial-off-api.md`, `official-docs/tutorials_get-the-nutriscore.md`, `official-docs/explain-product-attributes.md`, `official-docs/tutorials_get-ingredient-related-analysis.md`, live responses.

GreenCart is mainly about sustainability, but it shows the Nutri-Score next to the Green-Score and uses it as a tie breaker when suggesting alternatives (a greener product should not be much less healthy).

## What the Nutri-Score is

* A nutrition grade from **A** (best) to **E** (worst), based on the nutrition table per 100 g: energy, sugars, saturated fat, salt (negative points) and fibre, protein, fruits/vegetables/legumes (positive points).
* OFF computes the **2023 version** ("Nutri-Score v2"), which also needs the **ingredient list** and the **category**. Live `misc_tags` show both versions, for example `en:nutriscore-2021-e-2023-e`.
* Some categories are exempt (for example water, coffee, herbs), shown as "not applicable".

## Fields

| Field | Example (Nutella) | Meaning |
| --- | --- | --- |
| `nutriscore_grade` | `"e"` | Grade `a` to `e`, or `unknown` / `not-applicable` |
| `nutrition_grades` | `"e"` | Older name, same value (used in the tutorials) |
| `nutriscore_score` | `31` | Points (lower is better) |
| `nutriscore_data` | `{energy_points, sugars_points, ...}` | Details of the calculation |
| `nutrient_levels` | `{fat: "high", sugars: "high", salt: "low", "saturated-fat": "high"}` | Traffic light levels |
| `nutriments` | `{sugars_100g: 56.3, energy-kcal_100g: 539, ...}` | Nutrition table (structure being reworked in v3.5) |
| `nova_group` | `1` to `4` | Level of processing (4 = ultra processed) |
| `allergens_tags` | `["en:milk", "en:nuts", "en:soybeans"]` | Allergens |
| `ingredients_analysis_tags` | `["en:palm-oil-free", "en:vegan", ...]` | Palm oil, vegan, vegetarian status (values like `palm-oil`, `may-contain-palm-oil`, `palm-oil-content-unknown`) |

Search filter: `nutrition_grades_tags=a` (single value works; OR with `|` was blocked live).

## Missing Nutri-Score

Read `states_tags` and `misc_tags` (from the Nutri-Score tutorial):

| Condition | Message idea |
| --- | --- |
| `en:categories-completed` and no grade | "No Nutri-Score could be computed; the category may be an exception." |
| `en:categories-completed` and `en:nutrition-facts-to-be-completed` | "Nutrition facts are missing." |
| `en:categories-to-be-completed` and `en:nutrition-facts-completed` | "The category is missing." |
| both to be completed | "Nutrition facts and category are missing." |
| `misc_tags` has `en:nutriscore-missing-fiber` | "Fibre is not given, so its possible positive effect is not counted." |
| `misc_tags` has `en:nutriscore-missing-category`, `en:nutriscore-missing-nutrition-data-sodium`, ... | Specific missing inputs |

## Official visuals

OFF asks apps to use only the official Nutri-Score assets:

* `https://static.openfoodfacts.org/images/attributes/dist/nutriscore-{a|b|c|d|e|unknown|not-applicable}.svg`
* Transition logos for the new formula (recommended to avoid confusion): `nutriscore-{grade}-new-{lang}.svg` with `lang` = `en`, `fr`, `nl`, `de`, `lb`. Belgium: Dutch and French are available.

## Product attributes: a ready made health and planet summary

Request `fields=attribute_groups&lc=en` (or `attribute_groups_en` in v2). Each attribute has `id`, `status` (`known`, `unknown`, `not-applicable`), `match` (0 to 100), `title`, `description_short`, `icon_url`. Real values for Nutella:

| Group | Attribute | Match | Title |
| --- | --- | --- | --- |
| nutritional_quality | nutriscore | 9 | Nutri-Score E |
| nutritional_quality | low_sugars | 0 | Sugars in high quantity |
| processing | additives | 100 | Without additives |
| allergens | allergens_no_nuts | 0 | Contains: nuts |
| environment | ecoscore | 35 | Green-Score D |
| environment | forest_footprint | 100 | Forest Footprint A |
| labels | labels_organic | 0 | Not an organic product |

The docs also describe the client side ranking OFF uses with these matches, which GreenCart could reuse for "personal preferences" (for example vegan or nut free as a must have):

* mandatory preference: score += match × 4, and exclude the product if match < 20
* very important: score += match × 2
* important: score += match

The list of all attributes: `GET /api/v3.4/attribute_groups` (or `/api/v2/attribute_groups`).
