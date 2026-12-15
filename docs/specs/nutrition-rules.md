# Nutrition rules (first draft, PoC)

Owner: Nora (nutrition-expert). Status: first draft, 2026-12-15.
Readers: Felix (data mapping), Kai (frontend), Wren (final copy), Sven (alternatives), Lucas and Iris (layout), Leonie (legal check), Quinn (tests).

Sources: `docs/05-nutri-score-and-health-data.md` (main), `docs/02`, `docs/03`, `docs/06`, `docs/07`, `docs/official-docs/tutorials_get-the-nutriscore.md` (the source doc 05 cites), and the fixtures in `docs/samples/`. Facts that are **not** in these sources are marked "Not in docs" and are not used in the first draft unless the orchestrator approves.

Note on spelling: "Nutri-Score" and "Green-Score" are proper names. Their hyphen is part of the name and is not a dash (CLAUDE.md rule 7 does not apply to it).

## 0. Scope of the first draft

| Item | First draft | Why |
| --- | --- | --- |
| Nutri-Score grade badge plus explanation on the product page | **Must** | PoC scope (CLAUDE.md) |
| Missing data reason (unknown Nutri-Score) | **Must** | doc 07 section 6 |
| Nutri-Score badge on each alternative card | **Must** | Needed so the guardrail is visible |
| Health guardrail and Nutri-Score tie breaker for alternatives | **Must** | Section 4 |
| `nutrient_levels` (fat, saturated fat, sugars, salt) as supporting detail | **Should** | Neutral, factual "why" for the grade |
| Allergens, NOVA, `ingredients_analysis_tags` (palm oil, vegan, vegetarian) | **Not shown** | Section 5 |
| Basket health indicator | **Not shown** | Section 7 |
| `nutriscore_score` (points) | **Not shown** | Adds no clarity for users; kept in the model for tests |

## 1. Reading the Nutri-Score from the API

### 1.1 Fields

| Data | v3.6 product (`/api/v3.6/product/{code}`) | v2 search and batch (`/api/v2/search`, `/cgi/search.pl`) | Notes |
| --- | --- | --- | --- |
| Grade | `nutriscore_grade` | `nutriscore_grade` | Same name in both versions (doc 02, "Field name differences") |
| Grade, older name | `nutrition_grades` | `nutrition_grades` | Same value (doc 05). Fallback only |
| Points | `nutriscore_score` | `nutriscore_score` | Lower is better. Not displayed |
| Nutrient levels | `nutrient_levels` | not in our search `fields` | Object with keys `fat`, `saturated-fat`, `sugars`, `salt` |
| Completion states | `states_tags` | not requested | Used for the missing data reason |
| Computation notes | `misc_tags` | not requested | Used for version and missing input notes |

Request facts for the engineers:

* doc 07 section 3.1 already requests `nutriscore_grade`, `nutriscore_score`, `states_tags`, `misc_tags`. **It does not request `nutrient_levels`** (doc 02 does). If the "Should" item is built, add `nutrient_levels` to the product `fields` (Felix / Ada).
* The alternatives search (doc 03, doc 07 section 3.5) requests `nutriscore_grade` only. That is enough for the guardrail. Do not add `states_tags` there; alternative cards never show a missing data reason.

### 1.2 Normalising the grade (one rule for every endpoint)

1. Take `nutriscore_grade`. If it is absent, null or an empty string, take `nutrition_grades`. If both are present and differ, use `nutriscore_grade`.
2. Trim and lowercase the value.
3. Map it to a status:

| Normalised value | Status | Grade |
| --- | --- | --- |
| `a`, `b`, `c`, `d`, `e` | `graded` | that letter |
| `not-applicable` | `not-applicable` | none |
| `unknown` | `unknown` | none |
| absent, null, empty string | `unknown` | none |
| any other value (unexpected) | `unknown` | none (log it for Felix) |

4. Grade order for comparisons: a = 1, b = 2, c = 3, d = 4, e = 5. `unknown` and `not-applicable` have **no** rank; they never take part in a "worse / better" comparison.

Suggested fields in our internal model (the architect owns the final shape; doc 07 section 4 has `nutri: { grade, score }`):

| Field | Meaning |
| --- | --- |
| `nutri.status` | `graded`, `unknown` or `not-applicable` |
| `nutri.grade` | `a` to `e`, or null |
| `nutri.score` | `nutriscore_score` or null (tests only) |
| `nutri.reason` | Reason id from section 1.3, only when status is `unknown` |
| `nutri.notes` | List of note ids from section 1.4, only when status is `graded` |
| `nutri.levels` | `nutrient_levels` object or null |

### 1.3 Reason for an unknown Nutri-Score (`states_tags`, then `misc_tags`)

Only when status is `unknown`. Evaluate top to bottom; the **first** match wins. Based on doc 05 "Missing Nutri-Score" and the OFF tutorial "Data completion flow".

| Order | Condition | Reason id | Sentence intent |
| --- | --- | --- | --- |
| 1 | `states_tags` has `en:categories-to-be-completed` **and** `en:nutrition-facts-to-be-completed` | `NS_MISSING_BOTH` | The nutrition facts and the product category are missing on Open Food Facts, so no Nutri-Score can be calculated yet. |
| 2 | `states_tags` has `en:categories-to-be-completed` **and** `en:nutrition-facts-completed` | `NS_MISSING_CATEGORY` | The product category is missing, so no Nutri-Score can be calculated yet. |
| 3 | `states_tags` has `en:categories-completed` **and** `en:nutrition-facts-to-be-completed` | `NS_MISSING_NUTRITION` | The nutrition facts are missing, so no Nutri-Score can be calculated yet. |
| 4 | `states_tags` has `en:categories-completed` (any other combination) | `NS_NOT_COMPUTED` | Open Food Facts could not calculate a Nutri-Score; the product category may be one of the exceptions. |
| 5 | `misc_tags` has `en:nutriscore-missing-category` | `NS_MISSING_CATEGORY` | as row 2 |
| 6 | `misc_tags` has any tag starting with `en:nutriscore-missing-nutrition-data-` | `NS_MISSING_NUTRIENT` | Some nutrition facts are missing (variable: nutrient name taken from the end of the tag, for example `sodium`). |
| 7 | none of the above, or `states_tags` / `misc_tags` absent | `NS_UNAVAILABLE` | No Nutri-Score is available for this product yet. Open Food Facts data is added by volunteers and may be incomplete. |

Rules:

* Never imply that an unknown Nutri-Score is a bad score. Use the `unknown` badge, never an E style colour.
* Optional (Could): a link "see or complete this product on Open Food Facts" to `https://world.openfoodfacts.org/product/{code}`. GreenCart itself never writes to OFF (PoC scope). The tutorial prompts "Add nutrition facts..." are for apps that write; we only link out.
* The tutorial also tests `en:nutrition-photo-to-be-selected` and `en:photos-to-be-uploaded`. Ignore them in the first draft (they concern photo contribution, which is out of scope).

### 1.4 Notes on a graded Nutri-Score (`misc_tags`)

Only when status is `graded`. Show every note that applies, below the grade, in this order.

| Note id | Condition | Sentence intent | Priority |
| --- | --- | --- | --- |
| `NS_NOTE_FIBRE` | `misc_tags` has `en:nutriscore-missing-fiber` | Fibre is not given on the pack data, so its possible positive effect on the grade could not be counted. (doc 05; OFF message `nutrition_grade_fr_fiber_warning`) | Must |
| `NS_NOTE_OLD_FORMULA` | `misc_tags` has a tag matching `en:nutriscore-2021-{x}-2023-{y}` with x different from y (letters a to e) | The package may show a different letter (x) because it can still use the older formula; GreenCart shows the 2023 calculation (y). | Should |
| `NS_NOTE_FVL_ESTIMATE` | `misc_tags` has `en:nutrition-fruits-vegetables-legumes-estimate-from-ingredients` | The amount of fruits, vegetables and legumes is not on the label; Open Food Facts estimated it from the ingredient list. | Could |

Facts and limits:

* The tag pattern `en:nutriscore-2021-{x}-2023-{y}` is documented in doc 05 with the example `en:nutriscore-2021-e-2023-e`; `en:nutriscore-2021-same-as-2023` also appears in the Nutella fixture. If the pattern does not match exactly, show no version note.
* The displayed grade is always `nutriscore_grade` (normalised), never the letter parsed from `misc_tags`.
* `NS_NOTE_FVL_ESTIMATE`: the OFF tutorial has the message ("estimated from the list of ingredients") but **does not document which tag triggers it**. The mapping to this tag is my inference from the tag name, so it is only a Could. Do not build it without Felix confirming on more products.

### 1.5 Nutrient levels (Should)

* Source: `nutrient_levels` object. Show the four keys in this order: fat, saturated fat, sugars, salt. Display key names readably (`saturated-fat` becomes "saturated fat").
* Values documented: `low` and `high` (doc 05, Nutella). Any other string is shown as given in plain text (for example "moderate"); **Not in docs**: the full value list and the thresholds behind each level. Do not invent thresholds.
* Always show the level as text next to any colour or icon (WCAG; never colour alone).
* Empty object `{}` or absent: hide the whole block. Do not write "no high nutrients".
* Wording intent: "{Nutrient}: {level} (per 100 g, Open Food Facts)". Allowed phrasing: "high in sugars", "low in salt". Not allowed: "too much sugar", "unhealthy fat".
* Per 100 g values (`nutriments`) are not requested in doc 07 and doc 05 says their structure is being reworked in v3.5. Not shown in the first draft.

## 2. Plain language explanation on the product page

Wren writes the final text from these rules. The intents below are meaning, not copy.

### 2.1 What we may say (all from docs 05 and 02)

| Intent id | When | Content we may state |
| --- | --- | --- |
| `NS_WHAT` | Always, near the badge (short), or behind an "about" toggle | The Nutri-Score is a nutrition grade from A (best) to E (lowest), based on the nutrition table per 100 g. |
| `NS_HOW` | Explanation panel | Energy, sugars, saturated fat and salt count against the grade; fibre, protein, and fruits, vegetables and legumes count in favour. |
| `NS_VERSION` | Explanation panel | Open Food Facts calculates the 2023 version, which also uses the ingredient list and the product category. |
| `NS_GRADE` | Status `graded` | "Nutri-Score {GRADE}" plus a neutral descriptor. For E, OFF's own short description is "Lower nutritional quality" (attribute sample). Descriptors for A to D are **not in the docs**: Wren writes neutral, parallel descriptors (same structure for every letter, no praise, no blame). |
| `NS_SOURCE` | Always | The grade is calculated by Open Food Facts from volunteer data, not by GreenCart. |
| `NS_NOT_APPLICABLE` | Status `not-applicable` | Some kinds of products, such as water, coffee or herbs, do not get a Nutri-Score. This is not a judgement of the product. |
| `NS_UNKNOWN` | Status `unknown` | Reason sentence from section 1.3. |
| `NS_DISCLAIMER` | Once in the Nutri-Score section | Data from Open Food Facts can be incomplete or wrong and is not medical or dietary advice (doc 06: data "must not be used for medical purposes"). |

### 2.2 What we must not say

1. **No food shaming or moral words**: not "bad", "unhealthy", "junk", "guilty", "sinful", "cheat", "treat yourself", "clean", "good for you", "healthy choice". Describe the grade and the nutrient levels; do not judge the food or the person.
2. **No medical or health claims**: nothing about diseases, weight, diabetes, heart health, children's health, allergies or "safe for". The Nutri-Score is a nutrition grade, not a health verdict.
3. **No diet advice**: not "eat less", "avoid", "limit", "only occasionally", "swap to stay healthy", portion advice.
4. **No inference beyond the data**: do not call an alternative "healthier"; say what the grades are. Do not say what the grade "means for you".
5. **No combined score**: never merge Nutri-Score and Green-Score into one number or one verdict.
6. **Unknown or not applicable is never shown as bad**: use the official `unknown` / `not-applicable` badge, neutral tone.
7. **Never colour alone**: always the letter plus text (the official badge contains the letter; its `alt` text states it).
8. **No alarm styling**: no red warning icons, shaking, or alert sounds for D or E.

### 2.3 Not in docs (domain knowledge, not used in the first draft without approval)

These are standard Nutri-Score facts I would normally include, but docs 01 to 08 do not contain them. The orchestrator may approve them; otherwise Wren must not use them:

* The Nutri-Score is designed to compare similar products (for example within one food group), not foods from very different groups.
* It is based on 100 g or 100 ml, not on a portion.
* It does not take into account processing level, additives, vitamins or minerals.
* The list of exempt categories (doc 05 names only water, coffee, herbs as examples; the full list is in an external Santé publique France document linked from the tutorial, not copied into our docs).

## 3. Official badge assets and trademark notes

### 3.1 Which asset to show

| Status | Asset (from doc 05, doc 02 and the OFF tutorial) | `alt` text intent |
| --- | --- | --- |
| `graded` | `https://static.openfoodfacts.org/images/attributes/dist/nutriscore-{grade}-new-{lang}.svg` | "Nutri-Score {GRADE}" |
| `unknown` | `.../nutriscore-unknown-new-{lang}.svg` | "Nutri-Score unknown" |
| `not-applicable` | `.../nutriscore-not-applicable-new-{lang}.svg` | "Nutri-Score not applicable" |

* Use the **transition logos** (`-new-`) because OFF computes the 2023 version and recommends them to avoid confusion with the old formula (doc 05; tutorial: "we recommend using the blue banner version"). The Nutella attribute fixture confirms OFF itself uses `nutriscore-e-new-en.svg`.
* The `unknown-new` and `not-applicable-new` file names come from the OFF tutorial (`docs/official-docs/tutorials_get-the-nutriscore.md`); doc 05 only lists the pattern for grades. If they fail to load, fall back to `nutriscore-unknown.svg` / `nutriscore-not-applicable.svg` (listed in doc 05).
* `{lang}`: `en` in the first draft (we call with `lc=en`). Available: `en`, `fr`, `nl`, `de`, `lb`. When the app gets Dutch or French, use `nl` / `fr`. For any other language use `en`; the tutorial says not to translate the assets ourselves.
* If the image fails entirely: show plain text "Nutri-Score {GRADE}" (or unknown / not applicable). Do **not** draw our own letter badge in the Nutri-Score style.

### 3.2 Use rules (from docs) and trademark notes

* OFF asks apps to use **only the official assets** (doc 05). Do not recolour, crop, redraw, animate the letters, restyle to glass, or rebuild the badge in CSS. Scaling as a whole is fine; keep its proportions.
* doc 02 calls the badges "free to use". Whether we hotlink from `static.openfoodfacts.org` or self host copies is an architecture and legal call (Ada, Leonie, Sam for CSP).
* Do not use the Nutri-Score badge or name as GreenCart branding (app logo, app icon, marketing claims such as "Nutri-Score approved").
* Always attribute the grade to Open Food Facts (`NS_SOURCE`); do not imply that GreenCart calculates it or that Open Food Facts or the Nutri-Score owners endorse GreenCart (doc 09, legal checks).
* **Not in docs**: who owns the Nutri-Score trademark and any formal usage conditions beyond "use only the official assets". Leonie must confirm before any public deploy.

## 4. Health guardrail for greener alternatives

This applies after Sven's Green-Score filter (`docs/specs/green-score-rules.md`) and at **every** fallback stage (country filter dropped, parent category).

### 4.1 The rule (decision)

Let `O` be the original product and `A` a candidate alternative, with grades normalised as in section 1.2.

| Case | O status | A status | Result | Flag on the card |
| --- | --- | --- | --- | --- |
| G1 | graded | graded, rank(A) minus rank(O) is **2 or more** | **Exclude** | |
| G2 | graded | graded, rank(A) minus rank(O) is 1 | Keep | Show both letters factually (`ALT_NS_ONE_LOWER`) |
| G3 | graded | graded, same grade | Keep | `ALT_NS_SAME` |
| G4 | graded | graded, better grade | Keep | `ALT_NS_BETTER` |
| G5 | graded | `unknown` | Keep | `ALT_NS_UNKNOWN` |
| G6 | graded | `not-applicable` | Keep | `ALT_NS_NOT_APPLICABLE` |
| G7 | `unknown` or `not-applicable` | any | Keep (guardrail cannot be applied) | A's own badge; no comparison sentence (`ALT_NS_NO_COMPARISON`) |

So: **an alternative may be at most one Nutri-Score grade lower than the original**. This confirms Sven's proposed default ("not more than one grade worse").

Consequences worth knowing:

* If O is E, no candidate can be excluded (nothing ranks below E).
* If O is D, an E candidate is only one grade lower, so nothing is excluded either. Exclusion can only happen when O is A, B or C.
* Unknown alternatives are kept because OFF data is often incomplete (Bio-Time, the top Belgian alternative for Nutella, has no Nutri-Score). They are flagged and never described as healthier or equal.

### 4.2 Never relax the guardrail to fill the list

If fewer than 3 alternatives remain after the guardrail, follow Sven's fallback order (drop country, then parent category), applying the guardrail again. If still fewer than 3, show the ones that passed (even 1 or 2) or the empty state. Do not re add excluded products.

### 4.3 Tie breaker on Nutri-Score

Primary sort is Sven's (Green-Score descending). When two alternatives have the **same Green-Score value used by Sven's sort**:

1. Better Nutri-Score first: a, b, c, d, e.
2. Then `unknown` and `not-applicable` (treated as equal), after every graded product.
3. If still tied: Sven's next tie breaker if his spec has one; otherwise `code` ascending, so the order is stable and testable.

Nutri-Score never overrides a Green-Score difference (GreenCart is a sustainability coach). Its role is the guardrail plus the tie breaker.

### 4.4 Card wording intents for alternatives

| Intent id | Content |
| --- | --- |
| `ALT_NS_BETTER` | Nutri-Score {A grade}, compared with {O grade} for the current product. Factual; "better Nutri-Score" is allowed, "healthier" is not. |
| `ALT_NS_SAME` | Same Nutri-Score ({grade}). |
| `ALT_NS_ONE_LOWER` | Nutri-Score {A grade}, compared with {O grade}. Neutral, no warning icon. |
| `ALT_NS_UNKNOWN` | Nutri-Score not available for this product. |
| `ALT_NS_NOT_APPLICABLE` | Nutri-Score does not apply to this product. |
| `ALT_NS_NO_COMPARISON` | Only A's badge; no comparison sentence because the current product has no Nutri-Score. |

Every alternative card shows A's official badge (section 3.1).

## 5. Allergens, NOVA and ingredient analysis

### 5.1 Decision for the first draft: do not show them

Reasons:

* Not in the PoC scope list in CLAUDE.md.
* High risk of false reassurance. Evidence: the Bio-Time hazelnut spread fixture has `allergens_tags: []`, although its name ("Pâte à tartiner aux noisettes") indicates hazelnuts. An empty list would read as "no allergens".
* In the Nutella attribute fixture most of the 14 EU allergens are "Presence unknown" and NOVA is "not computed".

Engineers may still fetch and map these fields (doc 07 requests them) but must not render them. Whether to drop them from `fields` is Ada's call.

### 5.2 Rules ready for a later version (not built now)

If the orchestrator adds allergens, NOVA or diet labels later, these rules apply:

1. **Mandatory disclaimer next to any allergen display** (intent): data from Open Food Facts may be missing, incomplete or out of date; if you have an allergy, always check the package. OFF's own warning text in the attribute fixture says the same. Never a guarantee, never "safe for".
2. **"Contains" vs "may contain"**: `allergens_tags` gives "contains". Traces ("may contain") are documented only through product attributes (`allergens_no_milk` with title "May contain: milk", match 20, in the fixture) and the `traces_tags` filter name (doc 03). The content of a `traces_tags` field is **not in our samples**; Felix must verify it before use.
3. **Empty or missing allergen data is shown as "unknown"**, never as "none" or "allergen free".
4. Tag names displayed readably: strip `en:`, hyphens become spaces.
5. **NOVA**: `nova_group` 1 to 4 with its plain meaning (doc 05: 4 = ultra processed); missing means "processing level unknown". Wording intent is descriptive, never "avoid". Meanings of groups 1 to 3 beyond "1 = unprocessed" are in the skill notes, not in doc 05; Wren needs approval before using them.
6. **Palm oil**: only Sven's Green-Score rules may mention the threatened species malus; nutrition copy does not repeat it (no double counting).
7. Personal preferences (vegan, nut free) remain an extra; if built, the OFF ranking rule in doc 05 applies.

## 6. Worked examples

### 6.1 Nutella 3017624010701 (`product-v3.6-nutella-basic.json`, `product-v2-nutella-basic.json`)

| Step | Input | Result |
| --- | --- | --- |
| Grade | v3.6: `nutriscore_grade: "e"`, `nutrition_grades: "e"`; v2: same | status `graded`, grade `e`; identical for both versions |
| Badge | grade e, lang en | `nutriscore-e-new-en.svg`, alt "Nutri-Score E" |
| Points | `nutriscore_score: 31` | stored, not shown |
| Notes | `misc_tags` has `en:nutriscore-missing-fiber` | `NS_NOTE_FIBRE` shown |
| | `en:nutriscore-2021-e-2023-e` | 2021 equals 2023, so no `NS_NOTE_OLD_FORMULA` |
| | `en:nutrition-fruits-vegetables-legumes-estimate-from-ingredients` | `NS_NOTE_FVL_ESTIMATE` only if the Could item is built |
| Nutrient levels | doc 05: fat high, saturated fat high, sugars high, salt low (not in the basic fixture; needs `nutrient_levels` in `fields`) | "Fat: high, Saturated fat: high, Sugars: high, Salt: low (per 100 g)" in text |
| Allergens / NOVA | attribute fixture: contains nuts, may contain milk and soybeans; NOVA not computed | Not shown in the first draft |

Explanation in intents: `NS_GRADE` (E, "Lower nutritional quality"), `NS_HOW`, `NS_VERSION`, `NS_NOTE_FIBRE`, `NS_SOURCE`, `NS_DISCLAIMER`. Never "unhealthy".

### 6.2 Bio-Time 5400141101607 (`product-v3.6-biotime-organic-spread.json`)

| Step | Input | Result |
| --- | --- | --- |
| Grade | `nutriscore_grade: "unknown"` | status `unknown` |
| Badge | | `nutriscore-unknown-new-en.svg`, alt "Nutri-Score unknown" |
| Reason | fixture has no `states_tags` and no `misc_tags` (they were not requested in that call) | `NS_UNAVAILABLE` (row 7) |
| Nutrient levels | `nutrient_levels: {}` | block hidden |
| Allergens | `allergens_tags: []` | not shown; if shown later, it must read "unknown", never "none" |

With the full doc 07 field list the live response would include `states_tags`, and one of rows 1 to 4 could apply. Quinn needs synthetic fixtures for those branches (section 8).

### 6.3 Guardrail with the hazelnut spreads (O = Nutella, E)

Candidates from the samples: Bio-Time (Green-Score B 61, Nutri-Score unknown), Nocciolata original 8052575090360 (C 55, Nutri-Score e), Nocciolata Bio 8052575090384 (D 42, e), Kwatta fondant 5410018797420 (D 40, e). Oxfam Choco nut (C 50) has no Nutri-Score value in our samples.

* O is E, so nothing is excluded (G1 cannot apply).
* Bio-Time: G5, kept, `ALT_NS_UNKNOWN`.
* Nocciolata original, Nocciolata Bio, Kwatta: G3, `ALT_NS_SAME` ("Same Nutri-Score (E)").
* Order is decided by Green-Score (Sven): 61, 55, 42, 40. No Nutri-Score tie breaker needed.

### 6.4 Synthetic guardrail example (not from the API)

O has Nutri-Score B. Candidates, all passing Sven's Green-Score filter:

| Candidate | Green-Score | Nutri-Score | Case | Result |
| --- | --- | --- | --- | --- |
| X1 | 70 | d | G1 (two lower) | excluded |
| X2 | 70 | c | G2 | kept, `ALT_NS_ONE_LOWER` |
| X3 | 70 | a | G4 | kept, `ALT_NS_BETTER` |
| X4 | 70 | unknown | G5 | kept, `ALT_NS_UNKNOWN` |
| X5 | 80 | e | G1 | excluded, despite the best Green-Score |

Final order: X3 (70, a), X2 (70, c), X4 (70, unknown).

## 7. Basket health indicator

Not in the first draft. doc 07 mentions an optional "basket Nutri-Score average". If it is ever built: do not average letter grades into a new letter (that would create a grade the Nutri-Score does not define); show a neutral count per grade plus coverage ("Nutri-Score known for 5 of 8 products"), never a verdict on the basket or the shopper.

## 8. QA test cases

Fixtures: `docs/samples/`. Cases marked (S) need a synthetic fixture; Quinn should label those files as synthetic.

### Reading and normalising

| Id | Input | Expected |
| --- | --- | --- |
| N1 | Nutella v3.6 fixture | status graded, grade e, score 31 |
| N2 | Nutella v2 fixture | same as N1 |
| N3 | Bio-Time fixture | status unknown, grade null |
| N4 (S) | `nutriscore_grade: "not-applicable"` | status not-applicable |
| N5 (S) | `nutriscore_grade` absent, `nutrition_grades: "c"` | graded, c |
| N6 (S) | `nutriscore_grade: "B"` | graded, b (lowercased) |
| N7 (S) | `nutriscore_grade: ""` and no `nutrition_grades` | unknown |
| N8 (S) | `nutriscore_grade: null` | unknown |
| N9 (S) | `nutriscore_grade: "f"` | unknown, logged |
| N10 (S) | `nutriscore_grade: "b"`, `nutrition_grades: "c"` | graded, b |
| N11 | v2 search sample row (`nutriscore_grade: "e"`) | graded, e |

### Missing data reasons (status unknown)

| Id | `states_tags` / `misc_tags` | Expected reason |
| --- | --- | --- |
| R1 (S) | categories to be completed + nutrition facts to be completed | `NS_MISSING_BOTH` |
| R2 (S) | categories to be completed + nutrition facts completed | `NS_MISSING_CATEGORY` |
| R3 (S) | categories completed + nutrition facts to be completed | `NS_MISSING_NUTRITION` |
| R4 (S) | categories completed + nutrition facts completed | `NS_NOT_COMPUTED` |
| R5 (S) | no category state; `misc_tags` has `en:nutriscore-missing-category` | `NS_MISSING_CATEGORY` |
| R6 (S) | no category state; `misc_tags` has `en:nutriscore-missing-nutrition-data-sodium` | `NS_MISSING_NUTRIENT`, variable "sodium" |
| R7 | Bio-Time fixture (no tags) | `NS_UNAVAILABLE` |
| R8 (S) | graded e with `en:categories-to-be-completed` | no reason shown; grade wins |

### Notes and levels (status graded)

| Id | Input | Expected |
| --- | --- | --- |
| T1 | Nutella fixture | `NS_NOTE_FIBRE` present; no `NS_NOTE_OLD_FORMULA` |
| T2 (S) | `en:nutriscore-2021-d-2023-e`, grade e | `NS_NOTE_OLD_FORMULA` with x = D, y = E |
| T3 (S) | `en:nutriscore-2021-e-2023-e` only | no version note |
| T4 (S) | malformed `en:nutriscore-2021-x` | no version note, no crash |
| T5 | Bio-Time `nutrient_levels: {}` | levels block hidden |
| T6 (S) | Nutella levels from doc 05 | four rows in order fat, saturated fat, sugars, salt, each with text |
| T7 (S) | level value `moderate` | shown as text "moderate", no crash |

### Badges

| Id | Input | Expected |
| --- | --- | --- |
| B1 | Nutella | `nutriscore-e-new-en.svg`, alt "Nutri-Score E" |
| B2 | Bio-Time | `nutriscore-unknown-new-en.svg`, alt "Nutri-Score unknown" |
| B3 (S) | not-applicable | `nutriscore-not-applicable-new-en.svg` |
| B4 (S) | image fails to load (MSW 404) | text "Nutri-Score E", no homemade badge |
| B5 | axe check on product page | badge has a text alternative; grade not conveyed by colour alone |

### Guardrail and tie breaker

| Id | O | A | Expected |
| --- | --- | --- | --- |
| G1 (S) | b | d | excluded |
| G2 (S) | b | c | kept, `ALT_NS_ONE_LOWER` |
| G3 (S) | c | c | kept, `ALT_NS_SAME` |
| G4 (S) | c | a | kept, `ALT_NS_BETTER` |
| G5 (S) | a | unknown | kept, `ALT_NS_UNKNOWN` |
| G6 (S) | a | not-applicable | kept, `ALT_NS_NOT_APPLICABLE` |
| G7 | Bio-Time (unknown) as O, any A | kept, `ALT_NS_NO_COMPARISON` |
| G8 | Nutella (e) as O, samples in 6.3 | none excluded; order 61, 55, 42, 40 |
| G9 (S) | a | e (Green-Score far higher) | excluded |
| G10 (S) | table 6.4 | order X3, X2, X4; X1 and X5 excluded |
| G11 (S) | two A with equal Green-Score, both unknown | order by `code` ascending (unless Sven defines another tie breaker) |
| G12 (S) | guardrail leaves 1 candidate after all fallbacks | 1 card shown; no excluded product re added |
| G13 (S) | candidate excluded at the Belgium stage reappears at the no country stage | still excluded |

### Copy review checks (for Wren's text, checked by Nora and Quinn)

| Id | Check |
| --- | --- |
| C1 | No word from the list in 2.2 rule 1 appears in any Nutri-Score or alternative string |
| C2 | No medical, disease, weight or diet advice wording |
| C3 | No alternative string contains "healthier" or "healthy" |
| C4 | Unknown and not applicable strings contain no negative judgement |
| C5 | `NS_DISCLAIMER` present once in the Nutri-Score section |
| C6 | No allergen, NOVA, vegan or palm oil text rendered in the first draft |
| C7 | No dash used as punctuation in prose (CLAUDE.md rule 7) |

## 9. Open points

1. Approve or reject the "Not in docs" facts in section 2.3 for Wren.
2. Leonie: Nutri-Score trademark owner and conditions (not in docs); hotlinking vs self hosting the badges.
3. Felix / Ada: add `nutrient_levels` to the product `fields` if section 1.5 is built; confirm the `NS_NOTE_FVL_ESTIMATE` tag on more products.
4. Sven: align on "same Green-Score value" used for the tie breaker and on the final tie breaker after Nutri-Score.

Nora (nutrition-expert)
