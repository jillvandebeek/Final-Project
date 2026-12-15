# 4. Green-Score (formerly Eco-Score)

Sources: `official-docs/off_green-score.md` (https://world.openfoodfacts.org/green-score), `official-docs/tutorials_get-the-green-score.md`, the change log, the `product_ecoscore.yaml` schema and live responses.

## Name change: Eco-Score is now Green-Score

* Since the end of 2024 the **Eco-Score is called Green-Score** (renamed "for legal reasons").
* In the API, fields `ecoscore_*` became `environmental_score_*` from API **v3.1**. v2 and v3.0 still answer with `ecoscore_*`.
* Since September 2024 the scale has **7 grades, A+ to F** (before: 5 grades, A to E).
* In GreenCart's UI we should say **Green-Score**. Our project brief says "Eco-Score"; it is the same score under its new name.

## Grades

| Grade | Score (out of 100) | Impact |
| --- | --- | --- |
| A+ | 90 and above | Very low |
| A | 75 to 89 | Very low |
| B | 60 to 74 | Low |
| C | 45 to 59 | Moderate |
| D | 30 to 44 | High |
| E | 15 to 29 | Very high |
| F | below 15 | Very high |

API values for the grade: `a`, `b`, `c`, `d`, `e`, `f`, plus A+. The tutorial writes A+ as `a+`, while the badge file is named `green-score-a-plus.svg`; I did not find an A+ product during testing, so **accept both `a+` and `a-plus`** in code. Anything else (`unknown`, `not-applicable`, missing, null) means **no score**: show the grey "unknown" badge. The tutorial says: display the score if and only if the server sends a proper grade value.

The score itself can go **above 100 or below 0** in theory (LCA score plus bonuses minus penalties), so clamp it for display if needed.

## How the Green-Score is calculated

```
Green-Score = LCA score (0 to 100) + bonuses and penalties (from -30 to +25)
                                     (the sum of bonuses is capped at +25)
```

### Step 1: life cycle analysis (LCA) baseline, by category

* Every product is matched to a **category** in **Agribalyse**, the French environmental database from ADEME and INRAE.
* Agribalyse gives a life cycle analysis over **6 stages** (agriculture, processing, packaging, transportation, distribution, consumption) and **16 impact indicators** (climate change, ozone, water, land use, pollution, ...), combined into one number with the EU PEF method and turned into a score from 0 to 100.
* Every product in the same category starts with the **same** baseline. This is the main driver of the score: meat and cheese start low, vegetables and grains start high.

### Step 2: bonuses and penalties, per product

| Adjustment | Range | Based on | API location |
| --- | --- | --- | --- |
| **Production system** (labels) | +10 to +20 | Environmental labels: organic, fair trade, HVE, Label Rouge, Bleu Blanc Cœur, MSC/ASC | `adjustments.production_system` |
| **Origins of ingredients** | transport up to +15; environmental policy of the country -5 to +5 | Where the ingredients come from | `adjustments.origins_of_ingredients` |
| **Threatened species** | -10 | Ingredients bad for biodiversity, mainly **palm oil** | `adjustments.threatened_species` |
| **Packaging** | down to -15 | Materials, recyclability, recycled content, overpacking | `adjustments.packaging` |

When information is missing, OFF uses **average values** and marks the data as missing. For origins this means a -5 malus by default ("origins unknown").

## Fields in the API (v3.6 names)

| Field | Example (Nutella) | Meaning |
| --- | --- | --- |
| `environmental_score_grade` | `"d"` | Grade for the default/world context |
| `environmental_score_score` | `35` | Final score |
| `environmental_score_data.status` | `"known"` | Whether a score exists |
| `environmental_score_data.grades.{cc}` / `.scores.{cc}` | `be: "d"`, `be: 35` | **Country specific** grade and score (transport bonus depends on where you buy). About 65 country codes plus `world`. |
| `environmental_score_data.agribalyse` | see below | LCA baseline: `score`, `code`, `name_en`, `co2_total`, `co2_agriculture`, `co2_processing`, `co2_packaging`, `co2_transportation`, `co2_distribution`, `co2_consumption`, `ef_total` |
| `environmental_score_data.adjustments.production_system` | `{labels: [], value: 0, warning: "no_label"}` | Label bonus |
| `environmental_score_data.adjustments.origins_of_ingredients` | `{value: -5, warning: "origins_are_100_percent_unknown", aggregated_origins: [...]}` | Origin bonus/malus. Per country: `values.{cc}`, `transportation_scores.{cc}` |
| `environmental_score_data.adjustments.packaging` | `{value: -2, score: 81, packagings: [{material: "en:glass", shape: "en:jar", environmental_score_material_score: 81}], warning: "unscored_shape"}` | Packaging malus. Note `value` is the malus, `score` is the packaging score 0 to 100 |
| `environmental_score_data.adjustments.threatened_species` | `{}` or `{ingredient: "en:palm-oil", value: -10}` | Palm oil malus. `warning: "ingredients_missing"` when the ingredient list is unknown |
| `environmental_score_data.missing` | `{labels: 1, origins: 1, packagings: 1}` | Which inputs were missing (`ingredients` can appear too) |
| `environmental_score_data.missing_data_warning` | `1` | The score was computed with data gaps |
| `environmental_score_data.previous_data` | `{grade, score, agribalyse}` | Score under the previous Agribalyse version (3.1.1 vs 3.2) |
| `misc_tags` | `en:environmental-score-computed`, `en:environmental-score-missing-data-origins`, ... | Quick flags |

The `agribalyse.score` is the category baseline (the LCA score). `co2_total` is in **kg CO2 eq per kg of product** (Nutella: 9.11 kg, which OFF shows as "911 g CO2e per 100 g, equal to driving 4.7 km in a petrol car").

### Worked example 1: Nutella 400 g (3017624010701), Green-Score D

From `samples/product-v3.6-nutella-green-score-breakdown.json` and the knowledge panels:

| Part | Value | Why |
| --- | --- | --- |
| LCA baseline, category "Chocolate spread with hazelnuts" | 42 | Average for the category (grade D) |
| Production system | 0 | No environmental label |
| Origins of ingredients | -5 | Origins unknown, default malus |
| Packaging (glass jar) | -2 | Glass is fairly good (material score 81), but packaging details are incomplete |
| Threatened species | 0 | No palm oil detected |
| **Final** | **35 → D** | 42 + 0 - 5 - 2 + 0 |

### Worked example 2: Bio-Time organic hazelnut spread 400 g (5400141101607), Green-Score B

From `samples/product-v3.6-biotime-organic-spread.json`:

| Part | Value | Why |
| --- | --- | --- |
| LCA baseline | 51 (computed on the previous Agribalyse version) | Same kind of category |
| Production system | **+20** | `en:eu-organic` and `en:fairtrade-international` labels |
| Origins of ingredients | 0 | Unknown |
| Packaging | -10 | Jar, material unknown, so a bigger default malus |
| **Final** | **61 → B** | 51 + 20 + 0 - 10 |

Nice story for GreenCart: same type of product, two grades better, mostly thanks to organic and fair trade labels.

## Turning the data into plain language (the "why" in GreenCart)

Use the adjustment values and warnings to build sentences. Suggested mapping:

| Condition | Sentence (example) |
| --- | --- |
| `agribalyse.score` ≥ 60 | "Products in this category ({name_en}) generally have a low environmental impact." |
| `agribalyse.score` < 40 | "Products in this category ({name_en}) generally have a high environmental impact, mostly from {biggest co2 stage}." |
| biggest share of `co2_*` is agriculture | "Most of the impact comes from farming the ingredients." |
| `production_system.value` > 0 | "Bonus: certified labels ({labels}) reward better farming practices (+{value})." |
| `production_system.warning == "no_label"` | "No environmental label (organic, fair trade, ...) was found." |
| `origins_of_ingredients.value` > 0 | "Bonus: ingredients come from nearby / from countries with strong environmental policies (+{value})." |
| `origins_of_ingredients.warning == "origins_are_100_percent_unknown"` | "The origin of the ingredients is not known, so a small penalty was applied ({value})." |
| `packaging.value` ≥ -5 | "Packaging has a low impact ({materials})." |
| `packaging.value` ≤ -10 | "Packaging has a high impact ({materials}); it is hard to recycle or uses a lot of material." |
| `packaging.non_recyclable_and_non_biodegradable_materials` > 0 | "Part of the packaging is neither recyclable nor biodegradable." |
| `packaging.warning` present | "The packaging information is incomplete." |
| `threatened_species.value` < 0 | "Contains {ingredient} (for example palm oil), linked to deforestation (-10)." |
| `missing_data_warning == 1` | "Some information was missing, so this score is an estimate." |

The project brief mentions **transport**. In the Green-Score, transport is part of the **origins** adjustment (`transportation_score`) and part of the LCA (`co2_transportation`). Both can be shown.

### Shortcut: knowledge panels

OFF can return ready made, translated explanation panels (the official OFF app uses them). Request:

```
GET /api/v3.6/product/{barcode}.json?fields=knowledge_panels&lc=en&cc=be
```

Environment related panels (seen live, see `samples/product-v3.6-nutella-environment-knowledge-panels.json`):

| Panel id | Content (Nutella example) |
| --- | --- |
| `environment_card` | Group of all environment panels |
| `environmental_score` | "Green-Score D, High environmental impact", explanation and disclaimer |
| `environmental_score_agribalyse` | "Average impact of products of the same category: D (Score: 42/100)", CO2 per kg, table by stage |
| `environmental_score_production_system` | "No labels with environmental benefits" |
| `environmental_score_origins_of_ingredients` | "Missing origins of ingredients information", "Malus: -5" |
| `environmental_score_packaging` | "Packaging with a low impact", "Malus: -2" |
| `environmental_score_threatened_species` | "No ingredients that threaten species" |
| `environmental_score_total` | "LCA score: 42, sum of bonuses and maluses: -7, final score 35/100" |
| `carbon_footprint` | "911 g CO2e per 100 g, equal to driving 4.7 km in a petrol car", table by stage |
| `forest_footprint` | Deforestation risk grade (Envol Vert method) |
| `packaging`, `packaging_components`, `packaging_materials` | Packaging parts and materials |
| `origins_of_ingredients` | Origins summary |

Each panel has a `title_element` (title, subtitle, grade, icon), an `evaluation` (seen live: `good`, `bad`, `neutral`, `unknown`, or none) and `elements` (text with HTML, tables, images, actions).

Pros: translated by OFF, always matches the latest formula, little code. Cons: the full response is about 50 KB (57 panels), the texts are HTML, and the tone is OFF's, not ours. **Recommendation:** build our own short explanation from `environmental_score_data` (more control, smaller), and optionally use panel titles such as `carbon_footprint.title_element.title` for extra facts.

## Product attributes (alternative summary)

`fields=attribute_groups&lc=en` gives a standard summary with a `match` from 0 to 100. In the `environment` group:

```
ecoscore         known  35   "Green-Score D"       "High environmental impact"
forest_footprint known  100  "Forest Footprint A"  "No deforestation risk"
```

The `match` for the Green-Score equals the score (clamped 0 to 100). Could be handy for a compact "health vs planet" comparison.

## Country specific score and the "outside France" disclaimer

* The transport part of the score depends on the **country where the product is bought**. Pass `cc=be` (or read `environmental_score_data.scores.be` / `grades.be`). Nutella has the same score everywhere because its origins are unknown; other products differ (live example: BOERINNEKE chocopasta, world 42 vs Belgium 57).
* The tutorial says: **if your users are outside France, clearly show the experimental disclaimer at least once.** OFF's own text: *"The Green-Score was initially developed for France and it is being extended to other European countries. The Green-Score formula is subject to change as it is regularly improved."* GreenCart (Belgium) must show something like this, for example on first launch and in an "About the scores" page.

## When there is no Green-Score: messages to show

From the Green-Score tutorial. Read `states_tags` (and `misc_tags`):

| Condition | Message idea |
| --- | --- |
| `en:categories-completed` in `states_tags` and no grade | "We could not compute a Green-Score for this product. The category may not be specific enough or there is no environmental data for it yet." |
| `en:categories-to-be-completed` | "The category of this product is unknown, so no Green-Score can be computed." |
| `en:labels-to-be-completed` | "The Green-Score takes environmental labels into account. Labels on this product may be missing." |
| `en:origins-to-be-completed` | "The Green-Score takes the origin of ingredients into account. Origins are missing for this product." |
| `en:packaging-to-be-completed` or `en:packaging-photo-to-be-selected` | "Packaging details are missing, so the packaging impact is estimated." |
| `misc_tags` contains a "not computed" flag | No score at all. Older docs show `en:ecoscore-not-computed`; live tags now use the `en:environmental-score-*` prefix (for example `en:environmental-score-computed`), so check for both. |

GreenCart can link to the product page on OFF (`https://world.openfoodfacts.org/product/{code}`) so motivated users can complete the data there.

## Official badges

`https://static.openfoodfacts.org/images/attributes/dist/green-score-{a-plus|a|b|c|d|e|f|unknown}.svg`
