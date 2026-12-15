# Green-Score rules (domain spec, first draft)

Owner: Sven (sustainability-analyst). Status: first draft for the PoC, 2026-12-15.
Readers: Felix (off-data-engineer), Kai (frontend-engineer), Wren (ux-writer), Quinn (qa-engineer), Nora (nutrition-expert), Bram (behavioral-economist), Leonie (legal-privacy-advisor).

Sources used: `docs/04-green-score.md` (main), `docs/03-search-categories-and-alternatives.md`, `docs/07-greencart-build-plan.md` sections 3.4 to 3.6 and 4, `docs/06-rate-limits-polite-use-and-license.md`, `docs/08-live-test-log.md`, `docs/official-docs/off_green-score.md`, `docs/official-docs/tutorials_get-the-green-score.md` and the fixtures in `docs/samples/`.

How to read this spec:

* **MUST** rules are required for the PoC. **SHOULD** rules are strong defaults. Values in `CONFIG` boxes are tunable constants that live in one config file.
* "Sentence intent" describes what a sentence must say, never the final wording. Wren writes the final copy from these intents.
* Where the docs do not contain a fact, this spec says **NOT IN DOCS** and gives a defensive rule.
* Everything marked **[Sven decision]** is my own method choice (not an Open Food Facts rule) and must be explained on the About page.

---

## 1. Reading the Green-Score from the API

### 1.1 Field names per API version

v3.6 (product lookup) returns `environmental_score_*`; v2 (search, batch refresh) returns `ecoscore_*` (doc 04, doc 03 finding 5). The reader MUST try both, v3.6 name first.

| Concept | v3.6 field | v2 field |
| --- | --- | --- |
| World grade | `environmental_score_grade` | `ecoscore_grade` |
| World score | `environmental_score_score` | `ecoscore_score` |
| Details object (`D` below) | `environmental_score_data` | `ecoscore_data` |
| Belgian grade | `D.grades.be` | same path inside `ecoscore_data` |
| Belgian score | `D.scores.be` | same path inside `ecoscore_data` |
| Status | `D.status` (`"known"` seen live) | same |
| Data gaps | `D.missing`, `D.missing_data_warning` | same |
| Quick flags | `misc_tags` | `misc_tags` |

### 1.2 Grade normalisation

```
normaliseGrade(raw):
  if raw is not a string: return null
  g = lowercase(trim(raw))
  if g == "a+" or g == "a-plus": return "a-plus"
  if g in {"a","b","c","d","e","f"}: return g
  return null            // "unknown", "not-applicable", "", anything else
```

* A+ representation: **docs are unsure.** The tutorial writes `a+`, the badge file is `green-score-a-plus.svg`, and no A+ product was seen live (doc 04, doc 07 section 8). The defensive rule above accepts both and uses `"a-plus"` internally (it maps straight to the badge file name). Display label: "A+".
* Do not accept `aplus`, `A plus` or other spellings: they are not in the docs.
* Badge: `https://static.openfoodfacts.org/images/attributes/dist/green-score-{a-plus|a|b|c|d|e|f|unknown}.svg`.

### 1.3 Score normalisation

```
normaliseScore(raw):
  if raw is a finite number: return raw
  if raw is a string matching ^-?\d+(\.\d+)?$: return Number(raw)
  return null
```

The score can be below 0 or above 100 (doc 04). Keep the raw value for all calculations; clamp to 0..100 **only for display**.

### 1.4 Which grade and score to show (country rule)

GreenCart is for Belgium. The transport part depends on the country of purchase (doc 04, live example BOERINNEKE world 42 D vs Belgium 57 C).

```
beGrade  = normaliseGrade(D.grades.be)
beScore  = normaliseScore(D.scores.be)
wGrade   = normaliseGrade(p.environmental_score_grade ?? p.ecoscore_grade)
wScore   = normaliseScore(p.environmental_score_score ?? p.ecoscore_score)

if beGrade != null and beScore != null:  display = {grade: beGrade, score: beScore, basis: "be"}
else if wGrade != null:                   display = {grade: wGrade, score: wScore, basis: "world"}   // wScore may be null
else:                                     display = {grade: null, score: null, basis: null}   // unknown
```

Rules:

* MUST keep grade and score from the **same** context (never a Belgian grade with a world score).
* MUST show a grade **if and only if** a valid grade exists (tutorial rule). A numeric score without a valid grade is treated as unknown.
* If the API grade and the grade computed from the score with the thresholds in 1.6 disagree, show the **API grade** (it is the source) and log a warning. Do not "correct" it.
* Keep `wScore` in the model too (needed for alternatives, see 3.4).

### 1.5 Unknown, not applicable, estimated

| Situation | Detection | Behaviour |
| --- | --- | --- |
| Known | valid grade per 1.4 | Badge plus score plus explanation |
| Unknown | grade missing, null, `"unknown"`, empty, or any value not accepted by 1.2 | Grey `unknown` badge, no number, reasons from 1.7 |
| Not applicable | raw grade `"not-applicable"` | Grey `unknown` badge. Sentence intent: no Green-Score is available for this product. **NOT IN DOCS:** the meaning of `not-applicable` for the Green-Score is not explained in docs 01 to 08, so do not say why. |
| Estimated | `D.missing_data_warning == 1` **or** `misc_tags` contains `en:environmental-score-missing-data-warning` **or** any key in `D.missing` has value `1` | Show the grade with an "estimate" qualifier next to the badge (always visible, not only in a tooltip) |

The third estimate condition is a **[Sven decision]**: `missing` means OFF used average values (doc 04 step 2), so the score is an estimate even when `missing_data_warning` is absent (the trimmed Bio-Time v3.6 fixture has `missing` but no `missing_data_warning`).

### 1.6 Grade thresholds (official, doc 04 and off_green-score)

```
gradeFromScore(s):
  s >= 90 → "a-plus"   (Very low impact)
  s >= 75 → "a"        (Very low)
  s >= 60 → "b"        (Low)
  s >= 45 → "c"        (Moderate)
  s >= 30 → "d"        (High)
  s >= 15 → "e"        (Very high)
  else    → "f"        (Very high)
```

Used for: the category baseline grade (2.2), the basket grade (4.3) and the consistency check in 1.4. Never used to replace an API grade on a product.

### 1.7 No grade: reason messages

Use the doc 04 table "When there is no Green-Score". Check `states_tags` and `misc_tags`; show every matching reason (max 3, in this order):

| Order | Condition | Sentence intent |
| --- | --- | --- |
| 1 | `en:categories-to-be-completed` in `states_tags` | Category unknown, so no Green-Score can be computed |
| 2 | `en:categories-completed` in `states_tags` and no grade | Category may not be specific enough or no environmental data exists for it yet |
| 3 | `en:labels-to-be-completed` | Labels may be missing (only as context, labels alone do not block a score) |
| 4 | `en:origins-to-be-completed` | Origins are missing |
| 5 | `en:packaging-to-be-completed` or `en:packaging-photo-to-be-selected` | Packaging details are missing |
| fallback | none of the above | We could not find a Green-Score for this product |

`misc_tags` "not computed" flag: check both `en:ecoscore-not-computed` and any `en:environmental-score-not-computed` style tag (doc 04 says live tags use the `en:environmental-score-*` prefix; the exact "not computed" tag under the new prefix is **NOT IN DOCS**, so match the prefix `en:environmental-score-` plus `not-computed`). Always offer the OFF product page link so users can complete data.

### 1.8 Test cases (reading)

| ID | Input | Expected |
| --- | --- | --- |
| GS-R1 | Nutella v3.6 breakdown fixture | display `{grade:"d", score:35, basis:"be"}`, estimated `true` |
| GS-R2 | Nutella v2 basic fixture (`ecoscore_grade:"d"`, `ecoscore_score:35`, no data object) | display `{grade:"d", score:35, basis:"world"}` |
| GS-R3 | grade `"a+"` | `"a-plus"`, badge `green-score-a-plus.svg`, label "A+" |
| GS-R4 | grade `"a-plus"` | `"a-plus"` |
| GS-R5 | grade `"A"` with spaces `" A "` | `"a"` |
| GS-R6 | grade `"unknown"`, `"not-applicable"`, `null`, missing, `"g"` | unknown badge, no number |
| GS-R7 | world grade `"d"`, score `42`; `grades.be:"c"`, `scores.be:57` (BOERINNEKE 5411146260398, sort fixture) | display C 57, basis be |
| GS-R8 | `grades.be:"c"` but `scores.be` missing, world `"d"`/42 | display D 42, basis world (no mixing) |
| GS-R9 | score `"61"` (string) | 61 |
| GS-R10 | score 104, grade `"a-plus"` | badge A+, displayed number 100, raw 104 kept |
| GS-R11 | Bio-Time v3.6 fixture (has `missing`, no `missing_data_warning`) | estimated `true` |
| GS-R12 | `gradeFromScore` at 90, 89.9, 75, 74.9, 60, 45, 30, 15, 14.9, -3 | a-plus, a, a, b, b, c, d, e, f, f |

---

## 2. "Why this score" explanation

### 2.1 Structure and markers

Seven parts, in this order (doc 07 section 3.4). Each part gets one marker:

| Marker | Meaning |
| --- | --- |
| `positive` | The part improves the score or indicates a low impact |
| `negative` | The part lowers the score or indicates a high impact |
| `neutral` | Data is known and the effect is 0 or moderate |
| `unknown` | Data is missing, so OFF used a default or could not check |

**[Sven decision]** Doc 07 suggests three icons. I add `neutral` because "no label found, 0 points" is neither good nor bad, and calling it negative would overstate. Iris and Wren choose the icons; markers must not rely on colour alone (WCAG).

Context rule: if `display.basis == "be"`, use Belgian per country values (`values.be`, `transportation_values.be`) wherever they exist, so that the parts add up to the Belgian score. If basis is `world`, use the top level `value` fields.

Below, `A = D.adjustments`, `G = D.agribalyse`.

### 2.2 Part 1: category baseline

| Item | Rule |
| --- | --- |
| Input | `G.score`, `G.name_en` |
| Show when | `G.score` is numeric. If missing, hide part 1 and hide the total equation in part 6 (do **not** derive the baseline by subtraction, because the bonus cap could make that wrong). |
| Baseline grade | `gradeFromScore(G.score)` |
| Marker | baseline grade A+, A or B → `positive`; C → `neutral`; D, E or F → `negative` |
| Sentence intent | Products in the category {name_en} have, on average, a {impact word of the baseline grade} impact: grade {baseline grade} ({G.score}/100). Every product in this category starts from this value. |
| Extra intent | The category explains most of the score (doc 04: main driver). |

**[Sven decision]** Doc 04 suggests ≥ 60 and < 40 cut offs. I use the official grade table impact words instead, because OFF's own panel phrases it the same way ("Average impact of products of the same category: D (Score: 42/100)") and 40 to 44 is officially "High".

### 2.3 Part 2: ingredients and farming

Two sub facts.

**2a. Biggest CO2 stage**

| Item | Rule |
| --- | --- |
| Input | `G.co2_agriculture`, `G.co2_processing`, `G.co2_packaging`, `G.co2_transportation`, `G.co2_distribution`, `G.co2_consumption`, `G.co2_total` |
| Show when | `G.co2_total > 0` and at least one stage value is numeric |
| Computation | `top = argmax(stage)`, `share = round(100 × top / G.co2_total)` |
| Marker | none (this is context, not a score part) |
| Sentence intent | If share ≥ 50: most of the carbon footprint (about {share}%) comes from {stage}. If share < 50: the largest share of the carbon footprint (about {share}%) comes from {stage}. Stage names: agriculture → farming the ingredients; processing; packaging; transportation; distribution (shops); consumption (at home). |
| Honesty rule | Say "carbon footprint" (CO2), not "environmental impact": CO2 is 1 of the 16 indicators. |

**2b. Labels (production system)**

| Item | Rule |
| --- | --- |
| Input | `A.production_system.value`, `.labels`, `.warning`; `D.missing.labels` |
| `positive` | `value > 0`. Intent: certified labels {label names} add a bonus of +{value} points in the Green-Score method. |
| `neutral` | `value == 0` (with or without `warning == "no_label"`). Intent: no label with environmental benefits (such as organic or fair trade) was found, so no bonus. If `D.missing.labels == 1` add: label data may be incomplete. |
| `unknown` | `production_system` object missing |
| Label names | Map from `.labels`: `en:eu-organic` → EU organic; `en:fairtrade-international` → Fairtrade International; `fr:ab-agriculture-biologique` → AB Agriculture Biologique. Any other tag: strip the `xx:` prefix and replace hyphens with spaces. |
| Rule | Read labels from `production_system.labels` only, never infer the bonus from `labels_tags`. |

### 2.4 Part 3: transport and origins

| Item | Rule |
| --- | --- |
| Input | `O = A.origins_of_ingredients`: `value` / `values.be`, `transportation_values.be`, `epi_value`, `warning`, `aggregated_origins[].origin` and `.percent` |
| Effective value | `v = O.values.be` if basis be and present, else `O.value` |
| `unknown` | `O.warning == "origins_are_100_percent_unknown"` (overrides the others) |
| `positive` | `v > 0` |
| `negative` | `v < 0` (and no unknown warning) |
| `neutral` | `v == 0` and no warning |
| Intent, unknown with `v < 0` | The origin of the ingredients is not known, so a penalty of {v} points was applied. |
| Intent, unknown with `v == 0` | The origin of the ingredients is not known; no adjustment was applied. |
| Intent, positive | Bonus of +{v}: split into transport (+{transportation_values.be}) and environmental policy of the producing countries ({epi_value}), when those fields exist. Name up to 3 origins from `aggregated_origins` with their percent (skip `en:unknown`). |
| Intent, negative | Penalty of {v} because of the environmental policy of the producing countries. |
| Note | Transport also appears in the LCA (`co2_transportation`). Never say "local" or "imported" unless `aggregated_origins` supports it. |

Observation from the fixtures (not documented): Nutella gets -5 for 100% unknown origins, Bio-Time gets 0 with the same warning. Doc 04 says -5 is the default. **Rule: always use the value from the data; never assume -5.**

Check from the sort fixture: Belgian origins value equals `transportation_values.be + epi_value` (BOERINNEKE 15 + 2 = 17, Oxfam 3 + 0 = 3). Use this only as a QA cross check, never to compute.

### 2.5 Part 4: packaging

| Item | Rule |
| --- | --- |
| Input | `P = A.packaging`: `value` (the malus), `score` (0 to 100, higher is better), `packagings[].material`, `.shape`, `non_recyclable_and_non_biodegradable_materials`, `warning` |
| Materials text | From `P.packagings[]`: material plus shape, tag prefix stripped (`en:glass` + `en:jar` → glass jar). `en:unknown` material → unknown material. |
| `unknown` | `P` missing, or `P.warning == "packaging_data_missing"` |
| `positive` | `P.value >= -5` |
| `neutral` | `-9 <= P.value <= -6` **[Sven decision]**: doc 04 has no sentence for this band; OFF shows "medium impact" for -6 in its milk example |
| `negative` | `P.value <= -10` |
| Intent, positive | Packaging has a low impact ({materials}), penalty {value}. |
| Intent, neutral | Packaging has a medium impact ({materials}), penalty {value}. |
| Intent, negative | Packaging has a high impact ({materials}), penalty {value}. |
| Intent, unknown | Packaging details are missing, so a default penalty of {value} was applied. |
| Add on | If `non_recyclable_and_non_biodegradable_materials > 0`: part of the packaging is neither recyclable nor biodegradable. |
| Add on | If any `warning` (for example `unscored_shape`, `unspecified_material`, `packaging_data_missing`): the packaging information is incomplete. |
| Add on | If any material is `en:unknown`: the material of the {shape} is unknown. Do not claim this caused a specific penalty: BOERINNEKE has an unknown lid material and only −2, Bio-Time an unknown jar material and −10. |
| Never | Claim "recyclable", "plastic free" or "recycled" unless a field says so. The fixtures carry no recyclability field per component, so the PoC makes no positive recyclability claims. |

### 2.6 Part 5: biodiversity (threatened species)

| Item | Rule |
| --- | --- |
| Input | `T = A.threatened_species`: `value`, `ingredient`, `warning` |
| `negative` | `T.value < 0`. Intent: contains {ingredient name} (`en:palm-oil` → palm oil), linked to deforestation, penalty {value}. |
| `unknown` | `T.warning == "ingredients_missing"`. Intent: the ingredient list is missing, so we could not check for ingredients that threaten species. |
| `neutral` | `T` is `{}` or has `value` 0 and no warning. Intent: no ingredients that threaten species were detected. |
| Never | Say "palm oil free" based on this part. Palm oil and diet claims come from `ingredients_analysis_tags` and belong to Nora's rules. |

### 2.7 Part 6: total

```
labels  = A.production_system.value ?? 0
origins = effective v from 2.4 ?? 0
pack    = A.packaging.value ?? 0
species = A.threatened_species.value ?? 0
sum     = G.score + labels + origins + pack + species
```

* If `abs(sum − display.score) <= 0.5`: show the equation. Intent: {G.score} {signed labels} {signed origins} {signed pack} {signed species} = {display.score}, grade {display grade}. Show zero parts too (makes the method visible).
* Else, if positive bonuses `labels + max(origins, 0) > 25`: show an extra line "bonus cap" with value `25 − (labels + max(origins,0))`, then recheck. Source: bonuses capped at +25 (doc 04).
* Else (still no match, or `G.score` missing): do **not** show an equation. Show the parts and the final score separately, and log the mismatch. Never print an equation that does not add up.
* Show raw sums; clamp only the final displayed score.

### 2.8 Part 7: CO2 fact

| Item | Rule |
| --- | --- |
| Input | `G.co2_total` (kg CO2e per kg of product), `product_quantity` (g or ml, may be a string) |
| Pack CO2 | `co2Pack_kg = G.co2_total × qty_g / 1000`, only if `qty_g` is valid (finite, > 0) |
| Fallback | no valid quantity: show per kg only |
| Rounding | ≥ 1 kg: one decimal in kg; < 1 kg: whole grams |
| Car comparison | `km = co2Pack_kg / 0.19`, rounded to a whole km; < 1 km → "less than 1 km". Always "about". |
| Intent | About {co2Pack} kg CO2e for this {quantity text} pack, about as much as driving {km} km in a petrol car. Source: Agribalyse estimate for the category, via Open Food Facts. |
| Honesty | It is a **category average** from Agribalyse, not a measurement of this product. Labels, packaging and origins adjustments do not change `co2_total`. Never subtract or compare CO2 between two products of the same Agribalyse category as if it were a product difference. |

```
CONFIG  KG_CO2E_PER_KM_PETROL_CAR = 0.19
Derivation (doc 04, doc 07): OFF panel shows 911 g CO2e per 100 g = 4.7 km, so 0.911 / 4.7 = 0.194 kg per km, rounded to 0.19.
```

ml are treated as g (doc 02 says `product_quantity` is g or ml; density is **NOT IN DOCS**). Document this on the About page.

### 2.9 Estimate and missing data line

If estimated (1.5): add one line. Intent: some information was missing ({list}), so OFF used average values and this score is an estimate. List from `D.missing` keys with value 1: `labels` → labels, `origins` → origins of ingredients, `packagings` → packaging, `ingredients` → ingredients.

### 2.10 What not to show

* `previous_data` (older Agribalyse version): do not show.
* Knowledge panel HTML: not used (doc 04 recommendation); panel titles may be used only as a cross check.
* `ef_*` (PEF) values: not shown to users in the PoC.

### 2.11 Worked example A: Nutella 400 g, 3017624010701

Fixture: `docs/samples/product-v3.6-nutella-green-score-breakdown.json`. Basis be (`scores.be = 35`, `grades.be = "d"`). Origins use `values.be = -5`.

| Part | Inputs | Value | Marker | Content |
| --- | --- | --- | --- | --- |
| 1 Baseline | `score 42`, "Chocolate spread with hazelnuts" | 42, baseline grade D (High) | negative | category average D, 42/100 |
| 2a CO2 stage | agriculture 8.05 of 9.11 | 88% | none | most of the carbon footprint (about 88%) from farming the ingredients |
| 2b Labels | `labels []`, `value 0`, `warning no_label`, `missing.labels 1` | 0 | neutral | no environmental label found; label data may be incomplete |
| 3 Origins | `values.be -5`, warning 100% unknown | -5 | unknown | origin unknown, penalty -5 |
| 4 Packaging | glass jar, `value -2`, `score 81`, `warning unscored_shape` | -2 | positive | low impact (glass jar), penalty -2; information incomplete |
| 5 Species | `{}` | 0 | neutral | none detected |
| 6 Total | 42 + 0 − 5 − 2 + 0 | 35 | | equation shown, grade D |
| 7 CO2 | 9.11 kg/kg × 0.400 kg | 3.644 → **3.6 kg CO2e** | | 3.644 / 0.19 = 19.18 → **about 19 km** |
| Estimate | `missing_data_warning 1`; missing labels, origins, packagings | | | estimate line listing labels, origins of ingredients, packaging |

Note: the Nutella fixtures do not contain `product_quantity` (only `quantity: "400.0 g"`). The 400 g comes from doc 07 section 4 (`quantityGrams: 400` from `product_quantity`). QA fixtures for CO2 must add `"product_quantity": "400"`; without it, part 7 shows per kg only: **about 9.1 kg CO2e per kg**.

### 2.12 Worked example B: Bio-Time organic hazelnut spread 400 g, 5400141101607

Fixtures: `product-v3.6-biotime-organic-spread.json` (adjustments, `co2_total` only, `product_quantity "400"`) and the full `ecoscore_data` of the same product in `search-v2-sort-by-environmental-score.json` (baseline 51, Agribalyse version 3.1.1, `scores.be 61`, `missing_data_warning 1`).

| Part | Inputs | Value | Marker | Content |
| --- | --- | --- | --- | --- |
| 1 Baseline | `score 51` (v2 fixture), "Chocolate spread with hazelnuts" | 51, baseline grade C (Moderate) | neutral | category average C, 51/100 |
| 2a CO2 stage | agriculture 6.8500101 of 7.564940134 | 91% | none | most of the carbon footprint (about 91%) from farming the ingredients |
| 2b Labels | `en:eu-organic`, `en:fairtrade-international`, `value 20` | +20 | positive | EU organic and Fairtrade International, bonus +20 |
| 3 Origins | `values.be 0`, warning 100% unknown | 0 | unknown | origin unknown, no adjustment applied |
| 4 Packaging | `en:unknown` jar, `value -10`, `score 0`, `warning unscored_shape` | -10 | negative | high impact (jar, unknown material), penalty -10; information incomplete; material of the jar unknown |
| 5 Species | `warning ingredients_missing` | 0 | unknown | ingredient list missing, could not check |
| 6 Total | 51 + 20 + 0 − 10 + 0 | 61 | | equation shown, grade B |
| 7 CO2 | 7.564940134 × 0.400 | 3.026 → **3.0 kg CO2e** | | 3.026 / 0.19 = 15.93 → **about 16 km** |
| Estimate | missing ingredients, origins, packagings | | | estimate line |

With the v3.6 fixture **alone** (no `agribalyse.score`, no stage values): part 1 hidden, part 2a hidden, part 6 shows parts and final 61 **without** an equation, part 7 still works (3.0 kg, 16 km).

### 2.13 Worked example C: Oxfam Choco nut, 5400164164009 (palm oil and country)

From the sort fixture (`ecoscore_data`). Basis be: `scores.be 53`, `grades.be "c"`; world 50 C.

| Part | Value (be) | Marker |
| --- | --- | --- |
| Baseline 42, D | 42 | negative |
| Labels AB Agriculture Biologique, EU organic, Fairtrade International | +20 | positive |
| Origins Costa Rica 50.61%, Côte d'Ivoire 50.61%: transport +3, policy 0 | +3 | positive |
| Packaging glass pot | -2 | positive |
| Threatened species palm oil | -10 | negative |
| Total | 42 + 20 + 3 − 2 − 10 = **53, C** | |
| World check | 42 + 20 + 0 − 2 − 10 = 50 = `ecoscore_score` | |

Not estimated (no `missing`, no `missing_data_warning` in this fixture entry).

### 2.14 Test cases (explanation)

| ID | Input | Expected |
| --- | --- | --- |
| GS-E1 | Nutella breakdown fixture | parts and markers exactly as table 2.11; equation "42 + 0 − 5 − 2 + 0 = 35" |
| GS-E2 | Nutella + `product_quantity "400"` | CO2 3.6 kg, about 19 km |
| GS-E3 | Nutella without `product_quantity` | per kg only: 9.1 kg CO2e per kg; no km per pack |
| GS-E4 | Bio-Time full data (v2 fixture entry) | table 2.12; equation "51 + 20 + 0 − 10 + 0 = 61" |
| GS-E5 | Bio-Time v3.6 fixture only | part 1 and 2a hidden, no equation, final 61 B, CO2 3.0 kg, 16 km |
| GS-E6 | Oxfam (sort fixture) | be equation 53; palm oil part negative −10; origins positive +3 |
| GS-E7 | BOERINNEKE 5411146260398 (sort fixture) | be: 42 + 0 + 17 − 2 + 0 = 57, C; origins positive (transport +15, policy +2); packaging positive with incomplete note (`unspecified_material`) |
| GS-E8 | Product 6347402617066 (sort fixture) | 88 + 0 − 5 − 15 + 0 = 68, B; packaging unknown marker (`packaging_data_missing`, default −15); baseline category "Crepe, filled with chocolate..." |
| GS-E9 | Synthetic: labels 20, origins be 10, others 0, baseline 50, score 75 | positive sum 30 > 25 → bonus cap line −5; 50 + 20 + 10 − 5 = 75 |
| GS-E10 | Synthetic: sum differs from score by 3, no cap | no equation shown, mismatch logged |
| GS-E11 | `co2_total 0.8`, `product_quantity "250"` | 0.2 kg → shown as 200 g CO2e; km 1.05 → about 1 km |
| GS-E12 | `co2_total 0.5`, `product_quantity "100"` | 50 g CO2e; km 0.26 → less than 1 km |

---

## 3. Greener alternatives

### 3.1 Category choice

```
CONFIG  CATEGORY_DENYLIST = [
  "en:plant-based-foods-and-beverages", "en:beverages", "en:breakfasts", "en:snacks"
]   // from doc 03; extend after testing, each addition noted in this spec

pickCategory(categories_tags):
  candidates = [t for t in categories_tags
                if t starts with "en:"
                and t not in CATEGORY_DENYLIST]
  return last(candidates) or null
```

* Non `en:` tags (`fr:pates-a-tartiner`, `de:Other`) are always skipped (doc 03, doc 07 section 6).
* "Most specific" = last remaining `en:` tag (doc 03: "usually the last"). The list is not guaranteed to be ordered; if the bundled taxonomy (`categories.json`, doc 03) is available, prefer the candidate that is not a parent of any other candidate. This is a SHOULD.
* Nutella and Bio-Time: result `en:cocoa-and-hazelnuts-spreads`.
* No category left: no alternatives; intent "we cannot look for alternatives because the category of this product is unknown".

Parent category (for fallback): `GET /api/v2/taxonomy?tagtype=categories&tags={C}&fields=name,parents,children&lc=en` (doc 03) or the bundled taxonomy. Parent = first `en:` parent not in the denylist. Example: `en:hazelnut-spreads` → `en:sweet-spreads` (the `fr:` parent is skipped). The parent of `en:cocoa-and-hazelnuts-spreads` is **NOT IN DOCS**; doc 03 shows it as a child of `en:hazelnut-spreads`.

### 3.2 Search request (as documented in doc 03 and doc 07 section 3.5)

```
GET https://world.openfoodfacts.org/api/v2/search
    ?categories_tags={C}
    &countries_tags=en:belgium
    &page_size=50
    &fields=code,product_name,brands,ecoscore_grade,ecoscore_score,nutriscore_grade,image_front_small_url,product_quantity,labels_tags
```

No `sort_by`, no OR filters, no `ecoscore_tags` (blocked or unreliable, doc 03 findings 1 to 6). Check the content type before parsing. Only page 1 is read (so in big categories we see the 50 most popular products; acceptable for the PoC).

### 3.3 Steps and fallbacks

```
CONFIG  MIN_GAIN_POINTS = 5        [Sven decision]
CONFIG  MIN_RESULTS = 3, MAX_RESULTS = 5
CONFIG  MAX_SEARCHES_PER_ALTERNATIVES_REQUEST = 3   (search limit is 10 per minute per IP)

tier 1: C        + countries_tags=en:belgium
tier 2: C        without countries_tags          (only if fewer than MIN_RESULTS qualify so far)
tier 3: parent(C) + countries_tags=en:belgium    (only if still fewer than MIN_RESULTS)
```

Results are **accumulated** over tiers (never thrown away). Each candidate keeps the lowest tier in which it was found.

Filter, for each candidate `X` against product `P`:

1. `X` has a valid `ecoscore_grade` (1.2) **and** a numeric `ecoscore_score` (1.3).
2. `X.code != P.code`.
3. `norm(X.product_name) + "|" + norm(firstBrand(X.brands)) != same key of P` (other barcodes of the same product, doc 07 section 6).
4. `X.product_name` is not empty.
5. `X.score − P.score >= MIN_GAIN_POINTS` on the comparison basis (3.4).
6. Nutri-Score guardrail (3.5).

Then sort, dedupe, take:

```
sort by: tier ascending,
         comparison score descending,
         nutriRank ascending (a=1, b=2, c=3, d=4, e=5, unknown or not-applicable = 6),
         code ascending (deterministic)
dedupe:  key = norm(product_name) + "|" + norm(firstBrand(brands)); keep the first
take:    first MAX_RESULTS
norm(s): lowercase, Unicode NFD, remove diacritics, replace punctuation with space, collapse spaces, trim
firstBrand(brands): text before the first comma, or "" when missing
```

If after tier 3 fewer than 3 qualify: show what there is (1 or 2) with an intent "only {n} products in this category score clearly higher". If 0: intent "we found no product in this category with a Green-Score at least {MIN_GAIN_POINTS} points higher". Never relax `MIN_GAIN_POINTS` and never fill the list with unscored products.

`P` has no valid Green-Score: do not show "greener alternatives" (we cannot claim greener than unknown). Intent: we cannot compare because this product has no Green-Score. A list "rated products in the same category" without the word greener is a possible extra; I propose it to the orchestrator, not in the PoC.

Why `MIN_GAIN_POINTS = 5`: the score is built from category averages and defaults for missing data, so a 1 or 2 point difference is within the uncertainty and would be an overstated "greener" claim. 5 points is the smallest documented adjustment step (origins default −5, packaging −2 to −15 aside) and keeps such marginal cases out. This is a judgment, not an OFF rule.

Cache: `alt:{category}:{country}` for 24 hours (doc 07 section 5), owned by Felix.

### 3.4 Comparison basis

The default search fields return only the **world** score (`ecoscore_score`). A product page shows the Belgian score when present.

* MUST compare like with like. Default: compare `X.ecoscore_score` with `P.wScore` (world vs world), and show the world numbers inside the alternatives section, including for `P`.
* If both `P` and `X` have a Belgian score (for example when Felix confirms that a dotted field such as `ecoscore_data.scores.be` works in v2 search: **NOT IN DOCS**, dotted fields were only verified on v3.6 product reads), compare and show Belgian scores for all items in the list. Never mix bases in one list.
* For Nutella both are 35. For Oxfam they differ (world 50, be 53), so the card may show 50 while Oxfam's own page shows 53. Wren should add a small hint in that case ("score for products bought in Belgium may differ"); this is a known PoC limitation.

### 3.5 Nutri-Score guardrail (owned by Nora)

The guardrail defined in `docs/specs/nutrition-rules.md` (Nora, nutrition-expert) **applies and overrides this default**. Until her spec exists, use this proposal, which she may refine:

```
nutriRank: a=1, b=2, c=3, d=4, e=5; "unknown", "not-applicable", missing → null
allowed(X) =
  nutriRank(P) == null or nutriRank(X) == null   → true, with flag nutriUnknown on X if nutriRank(X) is null
  otherwise                                      → nutriRank(X) − nutriRank(P) <= 1
```

So: never suggest an alternative more than one Nutri-Score grade worse than the scanned product. An alternative with unknown Nutri-Score is allowed (Bio-Time has `nutriscore_grade: "unknown"`) but sorts after known grades at equal Green-Score and carries the flag. Health wording is Nora's.

### 3.6 "What is better" summary per alternative

Built only from fields we have for both products. Components, in this order:

1. **Points**: `delta = X.score − P.score` (same basis), integer. Intent: scores {delta} points higher on the Green-Score.
2. **Grade change** if the grades differ: from {P grade} to {X grade}.
3. **Labels**: environmental label groups present in `X.labels_tags` and absent in `P.labels_tags`:

   | Group | Tags (seen in docs/samples) |
   | --- | --- |
   | organic | `en:organic`, `en:eu-organic`, `fr:ab-agriculture-biologique` |
   | fair trade | `en:fair-trade`, `en:fairtrade-international`, `en:max-havelaar` |

   Intent: carries the {group} label(s). HVE, Label Rouge, Bleu Blanc Cœur, MSC and ASC also earn the bonus (doc 04) but their tag ids are **NOT IN DOCS**; Felix may add them after verifying the tag ids. Labels outside this list (for example `en:rainforest-alliance`, `en:no-palm-oil`, `en:no-gluten`) are never mentioned as environmental advantages.
4. **Flags**: tier 2 → intent "not confirmed as sold in Belgium"; tier 3 → intent "from the wider category {parent name}"; `nutriUnknown` → Nora's wording.

Claim rules for the summary:

* MUST NOT state a cause ("greener **because** organic"). The search response does not contain the adjustments, and a difference can come from other parts. Example: Bio-Time vs Nutella is +26 points; labels give +20, origins +5 (0 vs −5), packaging −8 (−10 vs −2) and the baseline +9, because Bio-Time is still computed on Agribalyse 3.1.1 (baseline 51) and Nutella on 3.2 (baseline 42). So "scores 26 points higher; carries organic and fair trade labels" is correct, "26 points better thanks to its labels" is not.
* Optional extra (only if full `ecoscore_data` of both products is already cached): the part with the biggest positive difference may be named, but only if both products have the same `agribalyse.version`; otherwise no part is named.

### 3.7 Worked example D: Nutella against the category and country fixture

Fixture: `docs/samples/search-v2-category-and-country.json` (5 products, has `labels_tags` and `nutriscore_grade`; `brands` not present, so brand key is ""). `P` = Nutella: world 35, Nutri-Score e, `labels_tags ["en:no-gluten"]`. Treat as tier 1.

| Code | Name | Score | Nutri | Gain | Result |
| --- | --- | --- | --- | --- | --- |
| 8052575090384 | Nocciolata cacao & hazelnootpasta Bio | 42 | e | +7 | keep |
| 8052575090414 | Nocciolata intense sans lait | 29 | e | −6 | drop (not better) |
| 8052575090360 | Nocciolata original | 55 | e | +20 | keep |
| 3608580070764 | Pates a tartiner noisettes / hazelnootpasta | 35 | e | 0 | drop (gain < 5) |
| 5410018797420 | Kwatta fondant | 40 | e | +5 | keep (boundary: 5 ≥ 5) |

Output order: 8052575090360 (55), 8052575090384 (42), 5410018797420 (40). Three results, so no fallback.

Summaries:

* Nocciolata original: +20 points, D to C, organic label.
* Nocciolata cacao & hazelnootpasta Bio: +7 points, same grade D, organic label.
* Kwatta fondant: +5 points, same grade D, no label mentioned (Rainforest Alliance and UTZ are not in the list).

### 3.8 Worked example E: Nutella against the sort fixture (sorting and dedupe)

Fixture: `docs/samples/search-v2-sort-by-environmental-score.json` (8 products, `ecoscore_data` included, no `brands`, no `nutriscore_grade`, so all nutriRank null). `P` = Nutella 35 (world and be). All 8 pass the filter (lowest is 42, +7).

World basis (default):

| Rank | Code | Name | World | Note |
| --- | --- | --- | --- | --- |
| 1 | 6347401935888 | Pâte à tartiner chocolat noisette | 68 | kept (code ascending among the 68s) |
| (2) | 6347402617066 | Pate a tartiner chocolat noisette | 68 | removed by dedupe (same normalised name, same empty brand) |
| 2 | 5400141101607 | Pâte à tartiner aux noisettes (Bio-Time) | 61 | |
| 3 | 5411146223867 | Pâte à tartiner noisette | 55 | |
| 4 | 5419980032621 | Noisettes Chocolat | 55 | |
| 5 | 8001505002799 | Nocciolata | 55 | |
| cut | 5400164164009, 5411146260398 | Oxfam Choco nut (50), BOERINNEKE (42) | | beyond 5 |

Belgian basis (only if Belgian scores are available for all): 6347401935888 (68), 5400141101607 (61), 5419980032621 (59), 5411146260398 (57), 5411146223867 (55). Cut: 8001505002799 (55, code sorts after 5411146223867), 5400164164009 (53).

Data quality warning: the two 68 products are matched to the Agribalyse category "Crepe, filled with chocolate..." (baseline 88), not to "Chocolate spread with hazelnuts" (42). Our rules would rank them first. See the risks in the report.

### 3.9 Test cases (alternatives)

| ID | Input | Expected |
| --- | --- | --- |
| GS-A1 | Nutella `categories_tags` | category `en:cocoa-and-hazelnuts-spreads` |
| GS-A2 | `["en:breakfasts","fr:pates-a-tartiner","de:Other"]` | null, no alternatives, category unknown intent |
| GS-A3 | Example D | 3 results in the order of 3.7, no fallback search made |
| GS-A4 | Example E, world basis | 5 results as 3.8, 6347402617066 removed by dedupe |
| GS-A5 | Example E, Belgian basis | 5 results as listed in 3.8 |
| GS-A6 | Candidate with `ecoscore_grade:"unknown"`, score 70 | excluded |
| GS-A7 | Candidate equal to P's code | excluded |
| GS-A8 | Candidate gain +4 | excluded |
| GS-A9 | P Nutri c, candidate Nutri e (gain +20) | excluded by guardrail |
| GS-A10 | P Nutri c, candidate Nutri d | allowed |
| GS-A11 | P Nutri e, candidate Nutri unknown | allowed, flag nutriUnknown |
| GS-A12 | Two candidates score 55, Nutri b and unknown | b first |
| GS-A13 | Tier 1 gives 2 results | tier 2 is called; tier 1 items stay first; tier 2 items flagged |
| GS-A14 | Tiers 1 to 3 give 0 | no list, "none at least 5 points higher" intent, at most 3 searches made |
| GS-A15 | P without valid grade | no alternatives list, "cannot compare" intent, no search made |
| GS-A16 | HTML 503 response from search | no list, search temporarily unavailable (Felix's error rule) |

---

## 4. Basket score

The API has no basket; this is our own method (doc 07 section 3.6) and MUST be explained on the About page.

### 4.1 Item data

Each basket line: `{code, units}` with `units` an integer ≥ 1. From the product model: `display.score`, `display.grade`, `G.co2_total`, `product_quantity`.

```
CONFIG  DEFAULT_WEIGHT_G_PER_UNIT = 500      (doc 07 example value)

qty_g = Number(product_quantity)             // "400" → 400
if qty_g is finite and qty_g > 0:  w_i = qty_g × units_i,  weightEstimated = false
else:                              w_i = 500 × units_i,   weightEstimated = true
```

* ml are treated as g (assumption, About page).
* Do not parse the free text `quantity` ("400.0 g", "2 x 200 g") in the PoC: too error prone. Missing `product_quantity` uses the default and the flag.

### 4.2 Basket score

```
scored = items with a valid display grade (1.4) and a numeric display score
W      = Σ_{i in scored} w_i
S      = Σ_{i in scored} score_i × w_i
raw    = S / W                                     (only if scored is not empty)
shown  = Math.round(raw)                           // integer for display
grade  = gradeFromScore(shown)                     [Sven decision]
```

* Use raw (unclamped) item scores in the sum. Clamp only `shown` for display.
* The grade is computed from the **rounded** score so that the number and the letter never contradict each other (raw 44.5 shows 45 and C, not 45 and D).
* Weights of estimated items are used; if any scored item has `weightEstimated`, show a note that some weights are estimated.
* Score basis: each item uses its own `display.score` (Belgian when available, else world). Basket items usually come from product lookups, so this is mostly Belgian.

### 4.3 Coverage

`n = |scored|`, `m = number of lines` (not units). Intent: score based on {n} of {m} products. If `n == 0` (empty basket or nothing scored): no score, no grade; intent explains why (empty, or no product in the basket has a Green-Score).

**[Sven decision]** If `n / m < 0.5`, show the score with an extra caution intent ("based on less than half of your products"). Not in the docs; prevents a confident grade from one item in a large basket.

### 4.4 Basket CO2 and car comparison

```
co2Items = items with numeric G.co2_total > 0 (scored or not)
CO2_kg   = Σ_{i in co2Items} G.co2_total_i × w_i / 1000
km       = CO2_kg / 0.19
```

* Display: about {CO2} kg CO2e (one decimal; whole grams below 1 kg), about {km} km by petrol car (whole km; "less than 1 km" below 1).
* CO2 coverage: "CO2 based on {k} of {m} products" whenever `k < m`.
* If any item in `co2Items` has `weightEstimated`, mark the CO2 as including estimated weights.
* Source line: Agribalyse category averages via Open Food Facts; climate impact only.

### 4.5 Biggest impact item

`argmax_i (G.co2_total_i × w_i)` over `co2Items`. Intent: {name} accounts for the largest share of the basket's estimated CO2 (about {x} kg, {share}%). Tie: first in basket order.

### 4.6 Best swap

```
for each item i in scored with a top alternative X_i (first item of its alternatives list, section 3):
    gain_i = (score(X_i) − score_i) × w_i / W            // same weight: the user buys the same amount
bestSwap = argmax gain_i, only if round(gain_i, 1) >= 1.0
tie: higher score(X_i), then basket order
newBasket = raw + gain_i,  shown and graded as in 4.2
```

* `score(X_i)` is the score shown in the alternatives list (its basis, see 3.4).
* Items without a computed alternatives list are skipped. Whether the basket view triggers alternative searches, and how many, is an architecture decision for Ada and Felix (search budget 10 per minute).
* Unscored items are never swap candidates (no comparison possible).
* Intent: swapping {item} for {X} would raise the basket score from {shown} to {new shown} (grade {old} to {new}), on the Green-Score. No CO2 promise for the swap (CO2 is the category average, see 2.8).

### 4.7 Worked example F (doc 07 / skill example)

Assume Nutella with `product_quantity "400"` (see 2.11 note) and Bio-Time `"400"`.

| Item | Units | Score (be) | w (g) | score × w | co2_total | CO2 (kg) |
| --- | --- | --- | --- | --- | --- | --- |
| Nutella 3017624010701 | 1 | 35 | 400 | 14,000 | 9.11 | 3.644 |
| Bio-Time 5400141101607 | 2 | 61 | 800 | 48,800 | 7.564940134 | 6.051952 |
| Unknown product (no grade, no quantity, no Agribalyse) | 1 | none | 500 (estimated) | excluded | none | excluded |

* Basket score: 62,800 / 1,200 = 52.333 → **52, grade C**.
* Coverage: **2 of 3**. Ratio 0.67, no caution.
* Weight note: not shown (the estimated item is not scored and has no CO2).
* CO2: 3.644 + 6.051952 = 9.695952 → **about 9.7 kg CO2e**; CO2 coverage 2 of 3.
* Car: 9.695952 / 0.19 = 51.03 → **about 51 km**.
* Biggest impact: **Bio-Time**, 6.05 kg (62%).
* Best swap, using example D's top alternative for Nutella (Nocciolata original, world 55) and no qualifying alternative for Bio-Time (nothing ≥ 66 in that fixture): gain = (55 − 35) × 400 / 1,200 = **6.67** → new raw 59.0 → **59, grade C**. Intent: from 52 to 59, grade stays C.

### 4.8 Worked example G (default weight and rounding)

| Item | Units | Score | w | score × w | CO2 |
| --- | --- | --- | --- | --- | --- |
| Oxfam Choco nut, `product_quantity "400"` | 1 | 53 (be) | 400 | 21,200 | 9.11 × 0.4 = 3.644 |
| Nutella, no `product_quantity` | 1 | 35 | 500 (estimated) | 17,500 | 9.11 × 0.5 = 4.555 |

* Score: 38,700 / 900 = 43.0 → **43, grade D**. Weight note shown.
* Coverage 2 of 2.
* CO2: 8.199 → **about 8.2 kg CO2e**, includes estimated weights. Car: 43.15 → **about 43 km**.
* Biggest impact: Nutella, 4.555 kg (56%).

### 4.9 Test cases (basket)

| ID | Input | Expected |
| --- | --- | --- |
| GS-B1 | Example F | 52, C; 2 of 3; 9.7 kg; 51 km; biggest Bio-Time; best swap Nutella → Nocciolata original, 59 C |
| GS-B2 | Example G | 43, D; weight note; 8.2 kg; 43 km |
| GS-B3 | Empty basket | no score, no grade, no CO2, empty intent |
| GS-B4 | Only unscored items | no score, coverage 0 of m, reason intent |
| GS-B5 | One item score 104 (grade a-plus), 400 g | raw 104, shown 100, grade A+ |
| GS-B6 | Items giving raw 44.5 | shown 45, grade C |
| GS-B7 | Items giving raw 44.49 | shown 44, grade D |
| GS-B8 | `product_quantity "0"` or `"abc"` | default 500 g × units, flagged |
| GS-B9 | 1 scored item of 3 lines | coverage 1 of 3, caution intent |
| GS-B10 | Basket CO2 0.6 kg | shown 600 g CO2e; 3.16 → about 3 km |
| GS-B11 | Best swap gain 0.94 | rounds to 0.9 < 1.0, no best swap shown |
| GS-B12 | Units 3 of a 250 g product | w = 750 |

---

## 5. Required disclaimers and claim wording rules

### 5.1 Disclaimers (MUST)

| ID | Where | Content intent | Source |
| --- | --- | --- | --- |
| D1 | First launch (once) and About page | The Green-Score was initially developed for France and is being extended to other European countries; it is experimental and its formula changes as it is improved. | Tutorial ("outside France ... at least once"), doc 04, OFF panel text |
| D2 | Next to every score marked estimated | Some data was missing, so this is an estimate. | doc 04, doc 06 item 4 |
| D3 | Footer, and product page link | Product data from Open Food Facts, ODbL; images CC BY-SA; link to the product page. | doc 06 (Leonie owns the exact text) |
| D4 | About page and near CO2 figures | CO2 is an Agribalyse category average (kg CO2e), climate only, not measured for this product. Car comparison is approximate. | doc 04, doc 07 |
| D5 | About page | Basket method: weighted by pack weight, only products with a score, default 500 g when weight is unknown, ml treated as g; this is GreenCart's own method, not an Open Food Facts score. | doc 07 section 3.6 |
| D6 | About page | Data is crowdsourced and may be incomplete or wrong. | doc 06 item 3 |

Wren writes the final text; Leonie checks D3 and the legal side.

### 5.2 Claim wording rules (in the spirit of the EU rules against greenwashing; Leonie confirms the legal detail)

Every environmental statement MUST:

1. trace to a field in `environmental_score_data` (or `ecoscore_data`) or to a rule in this spec;
2. name the measure: "on the Green-Score", "Green-Score B (61/100)", "according to Open Food Facts";
3. state unit and scope for numbers: "kg CO2e", "per pack" or "per kg", "for this 400 g jar";
4. use "about" for CO2 and km, and "estimate" when 1.5 says estimated;
5. compare only on the same basis (3.4) and as a difference in points or grades.

Forbidden words and claims (no exceptions in the PoC):

| Do not use | Use instead (intent) |
| --- | --- |
| eco friendly, green product, environmentally friendly, sustainable choice, good for the planet, planet friendly | Green-Score {grade} ({score}/100) |
| climate neutral, carbon neutral, zero impact, CO2 free | about {x} kg CO2e (Agribalyse estimate) |
| greener because of {label} | scores {n} points higher; carries {label} |
| local, imported, nearby (unless `aggregated_origins` shows it) | origins from {country} ({percent}%) |
| recyclable, plastic free, recycled (no field supports it in the PoC) | packaging: {material} {shape}, penalty {value} |
| palm oil free (from the Green-Score part) | no ingredients that threaten species were detected |
| the best product, the right choice, guilt free | one of the highest Green-Scores in this category among the products we found |
| any label implies a lower footprint | {label} gives a bonus in the Green-Score method |

Also:

* Use the names "Green-Score" and "Nutri-Score" and the official badges unaltered; never imply endorsement by Open Food Facts.
* No shaming of a product or user ("bad choice"). Describe impacts, not people.
* Charts and badges follow the same rules: no leaf or globe icon suggesting "eco" approval outside the official badge.

---

## 6. Open points (NOT IN DOCS)

1. Exact A+ API value (`a+` vs `a-plus`): both accepted (1.2).
2. Meaning of `not-applicable` for the Green-Score (1.5).
3. Exact "not computed" `misc_tags` value under the `en:environmental-score-` prefix (1.7).
4. Whether dotted fields (for example `ecoscore_data.scores.be`) or `cc=be` work in `/api/v2/search` to get Belgian scores for alternatives (3.4). Felix to test.
5. Tag ids for HVE, Label Rouge, Bleu Blanc Cœur, MSC and ASC in `labels_tags` (3.6).
6. Taxonomy parent of `en:cocoa-and-hazelnuts-spreads` (3.1).
7. Density for ml products (2.8, 4.1).
8. Why Bio-Time gets 0 instead of −5 for 100% unknown origins (2.4): rule uses the data value, so the app is unaffected.
