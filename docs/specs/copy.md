# GreenCart copy deck (first draft, English)

Owner: Wren (ux-writer). Status: first draft, 2026-12-15.
Code twin: `src/content/copy.en.ts` (exports `copyEn` and the type `Copy`). Keys in this deck match the keys in that file. If the two differ, the TS file is the build source and this deck must be updated.

Sources: `CLAUDE.md`, `docs/specs/green-score-rules.md` (Sven), `docs/specs/nutrition-rules.md` (Nora, sections 1 to 4 only, section 2.3 not used per Otto), `docs/specs/ux-flows-and-states.md` (Lucas, state IDs), `docs/specs/product-backlog.md` (Priya, acceptance wording), `docs/specs/nudge-review.md` (Bram), `docs/04-green-score.md`, `docs/06-rate-limits-polite-use-and-license.md`, `shared/contracts.ts` (error codes; `docs/specs/architecture.md` did not exist yet).

Orchestrator decisions applied (Otto, 2026-12-15): two separate search forms; no alternatives list for unscored products (P10); P11 claim wording and minimum; teaser says "higher Green-Score" without points; one neutral basket message for rises and drops; swap copy names both products and the kept quantity; best swap shows "about N"; no "healthier" anywhere.

---

## 1. Tone of voice

| We are | So we write | Not |
| --- | --- | --- |
| Friendly | "We could not find this product" | "Error 404" |
| Honest | "about 3.6 kg CO2e", "estimate", "Unknown" | precise looking numbers without "about", hiding gaps |
| Specific | "Green-Score B (61/100)", "26 points higher on the Green-Score" | "eco friendly", "sustainable choice", "good for the planet" |
| Calm | "Lots of requests right now. You can try again in 20 seconds." | "Hurry", red alarms, "Oops!" |
| Respectful | Describe the product, never the person | "bad choice", "unhealthy", "guilt free" |

House rules

1. Plain language, about B1. Short sentences, one idea each. Active voice.
2. Sentence case for titles and buttons. Buttons are verbs: "Look up", "Add to basket", "Swap", "Try again".
3. No dash used as punctuation. Use a comma, colon or full stop. Hyphens inside names stay: Green-Score, Nutri-Score, A+.
4. Names exactly: "Green-Score", "Nutri-Score", "Open Food Facts". "Formerly Eco-Score" appears once, on the About page.
5. Numbers: "35/100" on badges, "score 35 out of 100" for screen readers, "about 3.6 kg CO2e", "about 19 km". Signed values use a real minus sign (U+2212): "+20", "−5".
6. Every environmental sentence traces to Sven's spec. Every Nutri-Score sentence traces to Nora's spec, sections 1 to 4.
7. Labels are facts, not causes. Write "Has an organic label" and "this label gives a bonus in the Green-Score method". Never "thanks to its labels" or "greener because".
8. Unknown is never bad. Unknown and not applicable get neutral words and no warning tone.
9. No social proof, no urgency, no confirmshaming (Bram).
10. Every empty or error state names a next step.

Forbidden words (copy review check): eco friendly, green product, environmentally friendly, sustainable choice, good for the planet, climate neutral, carbon neutral, zero impact, local, imported, recyclable, plastic free, recycled, palm oil free, the best product, the right choice, guilt free, healthy, healthier, unhealthy, bad, junk, clean, treat, avoid, limit, "one of the greenest", "well rated".

---

## 2. Conventions for engineers

* Import: `import { copyEn } from "@/content/copy.en"`. Today `src/content/copy.ts` still imports the placeholder `copy.en.json`. **Kai:** switch `copy.ts` to `export const copy = copyEn; export type { Copy } from "./copy.en";` and delete `copy.en.json`. The keys that `App.tsx` and `SiteFooter.tsx` use (`app.name`, `app.tagline`, `footer.attribution`, `footer.attributionLinkLabel`, `footer.greenScoreDisclaimer`, `footer.dataDisclaimer`, `notFoundPage.title`, `notFoundPage.backHome`) still exist, so no component has to change.
* Templates take numbers the app has already computed (scores, km, shares, CO2 in kg). The constants `0.19`, `500`, `5` live in config, not in copy. The About page takes them through `about.build(config)`.
* `format.*` helpers: `gradeLabel("a-plus") = "A+"`, `signed(-5) = "−5"`, `co2(3.644) = "3.6 kg CO2e"`, `co2(0.2) = "200 g CO2e"`, `car(19.18) = "about as much as driving 19 km in a petrol car"`, `car(0.26) = "less than driving 1 km in a petrol car"`.
* Live region messages are in `live.*`. Toast text in `toast.*` is also sent to the live region (Lucas 2.4).
* Strings with an empty value (`ALT_NS_NO_COMPARISON`) mean "render nothing".
* Tag names that are not in a map (labels, ingredients): strip the `xx:` prefix and turn hyphens into spaces in the UI layer (Sven 2.3).

---

## 3. App shell, page titles, footer

### 3.1 Page titles (`pageTitle`)

| Key | Text |
| --- | --- |
| home | GreenCart: check a product |
| search(q) | Results for {q} · GreenCart |
| product(name) | {name} · GreenCart |
| productLoading | Loading product · GreenCart |
| productNotFound | Product not found · GreenCart |
| basket | Your basket · GreenCart |
| about | About the scores · GreenCart |
| notFound | Page not found · GreenCart |

### 3.2 Shell (`shell`)

| Key | Text |
| --- | --- |
| skipLink | Skip to main content |
| wordmarkAria | GreenCart, go to the start page |
| navAria | Main |
| nav.search / basket / about | Search / Basket / About |
| basketNavAria(n) | "Basket" when 0; "Basket, 1 product"; "Basket, 3 products" |
| backToResults | Back to results |
| opensInNewTab | (opens in a new tab) |
| loading | Loading |

### 3.3 Footer, every view (`footer`, D3, D6, GC-11)

| Key | Text |
| --- | --- |
| attribution | Product data from Open Food Facts, a free database built by volunteers. Database under the Open Database License (ODbL), product facts under the Database Contents License (DbCL), images under CC BY-SA. |
| attributionLinkLabel | Visit openfoodfacts.org (href `https://openfoodfacts.org`) |
| greenScoreDisclaimer | The Green-Score was developed for France and is still experimental in other countries, such as Belgium. Its formula can change. |
| dataDisclaimer | Data is added by volunteers and may be incomplete or wrong. |
| notEndorsed | GreenCart is an independent project. It is not run or endorsed by Open Food Facts. |
| aboutScoresLink | About the scores |
| aboutDataLink | About the data (to `/about#data-and-licenses`) |

Rationale: doc 06 requires the three licenses and a link to openfoodfacts.org. "Not endorsed" follows Sven 5.2 and Nora 3.2. **Leonie approves the final text.**

### 3.4 Disclaimers (`disclaimer`)

| ID | Key | Text | Where |
| --- | --- | --- | --- |
| D1 short | banner.title / body | About the Green-Score / The Green-Score was developed for France and is still experimental in other countries, such as Belgium. Its formula can change as it is improved. | M12 first visit banner (Home, Product, Basket) |
| | banner.dismiss / learnMore / aria | Got it / Learn more / Notice about the Green-Score | |
| D1 inline | inlineExperimental + inlineExperimentalLink | The Green-Score is experimental outside France. About the scores | Under the Green-Score block and under the basket score |
| D1 full | offFullText | "The Green-Score was initially developed for France and it is being extended to other European countries. The Green-Score formula is subject to change as it is regularly improved." | About page, quoted from Open Food Facts (doc 04) |
| D2 | estimate / estimateTag | Some information was missing, so this score is an estimate. / Estimate | Next to every estimated score |
| D4 | co2Source | Estimate for the product category (Agribalyse, via Open Food Facts). Climate impact only, not measured for this product. | Near every CO2 figure |
| D6 | crowdsourced | Data is added by volunteers and may be incomplete or wrong. | Product data source, About |

---

## 4. Home (`home`)

| State | Key | Text |
| --- | --- | --- |
| | title | Check a product |
| | intro | See its Green-Score and Nutri-Score, why it scores that way, and options that score higher. |
| | app.tagline | Check how your groceries score on the Green-Score and Nutri-Score. |
| H1 | nameSearch.formAria / label | Search by product name |
| H1 | nameSearch.placeholder | For example: hazelnut spread |
| H1 | nameSearch.hint | Type at least 2 letters, then press Search. |
| H1 | nameSearch.submit | Search |
| H1 | barcode.heading | Or enter the barcode |
| H1 | barcode.label | Barcode (8 to 14 digits) |
| H1 | barcode.placeholder | For example: 3017624010701 |
| H1 | barcode.hint | The number under the bars on the pack. Spaces are fine. |
| H2 | barcode.digitCount(n) | 1 digit / 13 digits |
| H1 | barcode.submit | Look up |
| H1 | examples.title / itemAria(name) | Try an example / Look up {name} |
| H1 | basketTeaser.title / body / link | Your basket / "3 products, basket score C." or "3 products, no basket score yet." / Open your basket |
| S2 | S2.tooShort | Type at least 2 letters of a product name. |
| B3x | B3x.empty | Type the barcode number first. |
| B3x | B3x.digitsOnly | Only digits are allowed. Remove letters and other signs. |
| B3x | B3x.wrongLength(n) | You typed 6 digits. A barcode has 8 to 14 digits. |
| H3 | H3.banner | You are offline. Saved products and your basket still work. |

Rationale: two separate forms (Otto decision 1). The error texts carry the phrases from GC-01 ("only digits are allowed", "8 to 14 digits") so tests can match them. Placeholders give an example, never instructions only, because placeholders disappear while you type.

---

## 5. Search results (`search`)

| State | Key | Text |
| --- | --- | --- |
| all | heading(q) | Results for "hazelnut spread" |
| R1 | R1.live | Searching (only after 1 s) |
| R1 / G5 | R1.slow | Still searching. Open Food Facts is slow right now. |
| R2 | R2.count(n, q) | 12 results for "choco" |
| R2 | R2.live(n) | 12 results |
| R2 | sortLabel / sortRelevance / sortGreenScore | Sort by / Relevance / Green-Score, highest first |
| R2 | sortNote | Products without a Green-Score are listed last. |
| R2 | endHint | Not here? Try a more specific name or enter the barcode. |
| R2 | greenUnknown / nutriUnknown | Green-Score unknown / Nutri-Score unknown |
| R2 | rowAria(name, brand, greenText, nutriText) | Nutella, Ferrero. Green-Score D. Nutri-Score E. |
| R3 | R3.title(q) | We found nothing for "{q}" |
| R3 | R3.tipsIntro + tips | You could try this: Check the spelling. / Use fewer words, for example "hazelnut spread". / Enter the barcode instead. |
| R3 | R3.barcodeLink | Enter a barcode |
| R3 | R3.live(q) | No results for "{q}" |
| R4 | R4.unnamed(code) | Unnamed product (3017624010701) |
| R6 | R6.title / body / barcodeButton | Search is temporarily unavailable / Search is temporarily unavailable. Try the barcode instead. / Enter a barcode |
| R7 | R7.savedNote | Saved results. They may be out of date. |
| R5 | see G1 | |

Rationale: R6 matches GC-10 criterion 8. Search rows show the general Green-Score from search; no extra marker (Iris 6.2), the product page is the reference.

---

## 6. Product (`product`)

### 6.1 Loading, not found, invalid

| State | Key | Text |
| --- | --- | --- |
| P1 | P1.hiddenHeading(code) | Loading product 3017624010701 |
| P1 / G5 | P1.slow | Still loading. Open Food Facts is slow right now. |
| P2 | P2.title (focus target, also live) | We could not find this product |
| P2 | P2.body(code) | Barcode {code} is not in the Open Food Facts database yet. You can add it there, so everyone can see its scores. |
| P2 | P2.addLink | Add it on Open Food Facts |
| P2 | P2.checkDigits / searchByName | Check the digits / Search by name |
| P2 | P2.checkDigitHint | The last digit does not match the others. Maybe there is a typo? |
| P2 | P2.nonFoodHint | Is it a cosmetic or another non food product? Open Food Facts covers food only. |
| P3 | P3.title / body | This does not look like a barcode / A barcode has 8 to 14 digits. Enter it below to look up the product. |
| P13 | (none) | Image placeholder is decorative, no text. |
| P14 | P14.unnamed | Unnamed product (with header.barcode: "Barcode {code}") |

Rationale: not found is an invitation, not an error (Lucas B4). The add link points to the OFF product page until Felix confirms a contribution URL (Lucas 11).

### 6.2 Header and data source

| Key | Text |
| --- | --- |
| header.imageAlt(name) | Front of the pack: {name} |
| header.imageCredit | Photo: Open Food Facts contributors, CC BY-SA |
| header.brandAndQuantity | Ferrero · 400 g |
| header.barcode(code) | Barcode {code} |
| dataSource.heading | Data source |
| dataSource.offLink | View on Open Food Facts (GC-02 criterion 6), plus shell.opensInNewTab |
| dataSource.note | Data is added by volunteers and may be incomplete or wrong. |

### 6.3 Scores block (P4 to P7b)

| State | Key | Example output (Nutella) |
| --- | --- | --- |
| P4 | scores.greenLabel / nutriLabel | Green-Score / Nutri-Score |
| P4 | scores.greenBadgeAlt(grade) | Green-Score D |
| P4 | scores.greenGradeLine(grade) | D · High impact |
| P4 | format.scoreOutOf(score) | 35/100 |
| P4 | scores.greenSummary(grade) | High environmental impact. |
| P4 | scores.greenAccessible(grade, score, estimated) | Green-Score D, score 35 out of 100, estimate |
| P4 | scores.liveSummary(name, greenText, nutriText) | Nutella. Green-Score D, score 35 out of 100, estimate. Nutri-Score E. |
| P5 | P5.tag / P5.line | Estimate / Some information was missing, so this score is an estimate. |
| P6 | scores.greenUnknownAlt | Green-Score unknown |
| P6 | P6.heading / intro | What is missing / We could not compute a Green-Score. |
| P6 | P6.shortReason(reason) | Green-Score unknown. {reason} |
| P6 | P6.offLink / offHint | See this product on Open Food Facts / Anyone can add missing information on Open Food Facts. |
| P6 | P6.basketNote | You can still add it to your basket. It will not count in the basket score. |
| P7b | P7b.body / offLink | Open Food Facts does not have enough data yet to give this product a Green-Score or a Nutri-Score. / See this product on Open Food Facts |

Impact words come from the official grade table (Sven 1.6): A+ and A very low, B low, C moderate, D high, E and F very high. The accessible name follows GC-03 criterion 7.

### 6.4 Add to basket and teaser

| Key | Text |
| --- | --- |
| basketAction.add / added | Add to basket / Added |
| basketAction.inBasket | In your basket |
| basketAction.stepperAria(name) | Quantity of {name} in your basket |
| basketAction.viewBasket | View basket |
| teaser.text(name, grade) | Higher Green-Score in this category: Nocciolata original, Green-Score C. |
| teaser.link | See alternatives |

Teaser: Otto decision 4 and Bram N1. No points in the teaser, because the alternatives list uses the general score and the page uses the Belgian score.

---

## 7. Why this score (`greenScore`)

### 7.1 Controls and markers

| Key | Text |
| --- | --- |
| why.heading / regionAria | Why this score |
| why.show / hide | Show the details / Hide the details |
| markers.positive / negative / neutral / unknown | Positive / Negative / No effect / Unknown |

Rationale: Iris proposed "Bonus:" and "Penalty:" as prefixes, but Sven's markers are not always bonuses. Nutella's packaging is marked positive (low impact) and still has a penalty of 2. Its baseline is marked negative and is not a penalty at all. "Positive / Negative / No effect / Unknown" is always true. **Iris and Aria:** please use these as the visible and hidden marker text.

### 7.2 Templates per part (Sven section 2)

Order: estimate line, 1 baseline, 2a CO2 stage, 2b labels, 3 origins, 4 packaging, 5 biodiversity, 6 total, 7 CO2.

| Part | Key | Template | Example output | Rule |
| --- | --- | --- | --- | --- |
| Estimate | estimate.line(missing[]) | Some information was missing ({list}), so Open Food Facts used average values. This score is an estimate. | Some information was missing (labels, origins of ingredients and packaging), so Open Food Facts used average values. This score is an estimate. | 2.9; names from `estimate.missingNames` |
| 1 | baseline.title | Category average | | 2.2 |
| 1 | baseline.text(category, grade, score) | On average, products in this category ({category}) have a {impact} impact: grade {G}, {score}/100. Every product in this category starts from this score, and it explains most of the final score. | On average, products in this category (Chocolate spread with hazelnuts) have a high impact: grade D, 42/100. ... | 2.2 intent and extra intent |
| 1 | baseline.missing | No category data available, so we cannot show the starting score. | | GC-05 crit. 11 (see open question 3) |
| 2a | co2Stage.text(stage, share) | share ≥ 50: Most of the carbon footprint (about {share}%) comes from {stage}. Else: The largest share of the carbon footprint (about {share}%) comes from {stage}. | Most of the carbon footprint (about 88%) comes from farming the ingredients. | 2.3; says "carbon footprint", not "impact" |
| 2a | co2Stage.stageNames | farming the ingredients, processing, packaging, transportation, distribution (shops), consumption (at home) | | 2.3 |
| 2b | labels.positive(names[], points) | Has the label(s) {names}. In the Green-Score method, this label gives / these labels give a bonus of +{points} points. | Has the labels EU organic and Fairtrade International. In the Green-Score method, these labels give a bonus of +20 points. | 2.3, 5.2: fact plus method, no cause |
| 2b | labels.neutral (+ missingData) | No label with environmental benefits (such as organic or fair trade) was found, so there is no bonus. (Label data may be incomplete.) | Nutella | 2.3 |
| 2b | labels.unknown | There is no label information for this product. | | 2.3 |
| 2b | labels.labelNames | EU organic, Fairtrade International, AB Agriculture Biologique | | 2.3 map |
| 3 | origins.unknownPenalty(v) | The origin of the ingredients is not known, so a penalty of {abs v} points was applied. | Nutella: a penalty of 5 points | 2.4; value from data, never assumed |
| 3 | origins.unknownZero | The origin of the ingredients is not known. No adjustment was applied. | Bio-Time | 2.4 |
| 3 | origins.positive(v, transport, policy) | Bonus of +{v} points for the origins of the ingredients (transport +{t}, environmental policy of the producing countries +{p}). | BOERINNEKE: Bonus of +17 points ... (transport +15, ... +2). | 2.4 |
| 3 | origins.negative(v) | Penalty of {abs v} points because of the environmental policy of the producing countries. | | 2.4 |
| 3 | origins.neutral | The origins of the ingredients do not change the score (0 points). | | my wording, Sven gave no intent for this case |
| 3 | origins.originList(list) | Origins: {name} ({pct}%), ... | Origins: Costa Rica (51%) and Côte d'Ivoire (51%). | 2.4; never "local" or "imported" |
| 4 | packaging.positive / neutral / negative(materials, v) | The packaging has a low / medium / high impact ({materials}), a penalty of {abs v} points. | The packaging has a low impact (glass jar), a penalty of 2 points. | 2.5 bands |
| 4 | packaging.unknown(v) | Packaging details are missing, so a default penalty of {abs v} points was applied. | 6347402617066: 15 points | 2.5 |
| 4 | packaging.nonRecyclable | Part of the packaging is neither recyclable nor biodegradable. | | 2.5 add on |
| 4 | packaging.incomplete | The packaging information is incomplete. | Nutella, Bio-Time | 2.5 add on, GC-05 crit. 7 |
| 4 | packaging.materialOfShapeUnknown(shape) | The material of the {shape} is unknown. | The material of the jar is unknown. | 2.5; no cause claimed |
| 4 | packaging.unknownMaterial | unknown material | "jar, unknown material" | 2.5 |
| 5 | threatenedSpecies.negative(ingredient, v) | Contains {ingredient}, which is linked to deforestation: a penalty of {abs v} points. | Contains palm oil, ...: a penalty of 10 points. | 2.6 |
| 5 | threatenedSpecies.unknown | The ingredient list is missing, so we could not check for ingredients that threaten species. | Bio-Time | 2.6 |
| 5 | threatenedSpecies.neutral | No ingredients that threaten species were detected. | Nutella | 2.6; never "palm oil free" |
| 6 | total.intro | Category average plus the adjustments gives the score. | | 2.7 |
| 6 | total.equation(parts) | {base} + {labels} − {origins} ... = {total}, grade {G} | 42 + 0 − 5 − 2 + 0 = 35, grade D | 2.7, GS-E1 (U+2212 minus) |
| 6 | total.equationSpoken(parts) | 42 plus 0 minus 5 minus 2 plus 0 equals 35, grade D | | aria-label for the equation |
| 6 | total.capLine(cap) | Bonuses are limited to +25 points in total, so 5 points were taken off. | GS-E9 | 2.7 |
| 6 | total.noEquation(score, grade) | Final score: 61/100, grade B. | GS-E5 | 2.7: never print a sum that does not add up |
| 7 | co2.perPack(kg, qty, km) | About {co2} for this {qty} pack, {car}. | About 3.6 kg CO2e for this 400 g pack, about as much as driving 19 km in a petrol car. | 2.8, GS-E2 |
| 7 | co2.perKg(kgPerKg) | About {x} kg CO2e per kg of product. The pack size is unknown, so we cannot show the total for this pack. | About 9.1 kg CO2e per kg ... | 2.8, GS-E3, GC-05 crit. 10 |
| 7 | co2.source | Estimate for the product category (Agribalyse, via Open Food Facts). Climate impact only, not measured for this product. | | D4 |
| 7 | co2.missing | No category data available, so there is no CO2 estimate. | | GC-05 crit. 11 |

Small values: `co2(0.2)` gives "200 g CO2e" (GS-E11), km below 1 gives "less than driving 1 km in a petrol car" (GS-E12).

### 7.3 No Green-Score reasons (`greenScore.noGrade`, Sven 1.7, show up to 3 in this order)

| Key | Text |
| --- | --- |
| reasons.categoriesToBeCompleted | The category of this product is unknown, so no Green-Score can be computed. |
| reasons.categoriesCompleted | The category may not be specific enough, or there is no environmental data for it yet. |
| reasons.labelsToBeCompleted | Labels on this product may be missing. The Green-Score takes environmental labels into account. |
| reasons.originsToBeCompleted | The origins of the ingredients are missing. |
| reasons.packagingToBeCompleted | Packaging details are missing. |
| reasons.fallback | We could not find a Green-Score for this product. |
| notApplicable | No Green-Score is available for this product. (Sven: do not say why) |

---

## 8. Nutri-Score (`nutriScore`)

### 8.1 Badge and grade line

| Key | Text |
| --- | --- |
| badgeAlt(grade) / unknownAlt / notApplicableAlt | Nutri-Score E / Nutri-Score unknown / Nutri-Score not applicable (also the text fallback when the image fails, Nora 3.1) |
| gradeLine(grade, descriptor) | Nutri-Score E: Lowest of the five grades |
| unknownLine / notApplicableLine | Nutri-Score unknown / Nutri-Score not applicable |
| why.show / hide | Show Nutri-Score details / Hide Nutri-Score details |

Grade descriptors (`gradeDescriptors`), **for Nora's review**:

| Grade | Descriptor |
| --- | --- |
| A | Highest of the five grades |
| B | Second of the five grades |
| C | Middle of the five grades |
| D | Fourth of the five grades |
| E | Lowest of the five grades |

Rationale: Nora asks for neutral, parallel descriptors with no praise and no blame. These only say where the letter sits on the scale, which `what` already explains ("A (best) to E (lowest)"). I did not use OFF's "Lower nutritional quality" for E, because the other letters have no matching OFF text and the set would not be parallel. Option B if Nora prefers quality wording: "Grade A on a scale from A (best) to E (lowest)", the same pattern for each letter.

### 8.2 Explanation panel (Nora 2.1)

| Intent | Key | Text |
| --- | --- | --- |
| NS_WHAT | what | The Nutri-Score is a nutrition grade from A (best) to E (lowest), based on the nutrition table per 100 g. |
| NS_HOW | how | Energy, sugars, saturated fat and salt count against the grade. Fibre, protein, and fruits, vegetables and legumes count in its favour. |
| NS_VERSION | version | Open Food Facts calculates the 2023 version, which also uses the ingredient list and the product category. |
| NS_SOURCE | source | The grade is calculated by Open Food Facts from data added by volunteers, not by GreenCart. |
| NS_NOT_APPLICABLE | notApplicable | Some kinds of products, such as water, coffee or herbs, do not get a Nutri-Score. This is not a judgement of the product. |
| NS_DISCLAIMER | disclaimer (once per section) | Open Food Facts data can be incomplete or wrong. This is not medical or dietary advice. |

### 8.3 Unknown reasons (`reasons`, Nora 1.3) and notes (`notes`, Nora 1.4)

| Id | Text |
| --- | --- |
| NS_MISSING_BOTH | The nutrition facts and the product category are missing on Open Food Facts, so no Nutri-Score can be calculated yet. |
| NS_MISSING_CATEGORY | The product category is missing, so no Nutri-Score can be calculated yet. |
| NS_MISSING_NUTRITION | The nutrition facts are missing, so no Nutri-Score can be calculated yet. |
| NS_NOT_COMPUTED | Open Food Facts could not calculate a Nutri-Score. The product category may be one of the exceptions. |
| NS_MISSING_NUTRIENT(nutrient) | Some nutrition facts are missing (sodium), so no Nutri-Score can be calculated yet. |
| NS_UNAVAILABLE | No Nutri-Score is available for this product yet. Open Food Facts data is added by volunteers and may be incomplete. |
| offLink | See or complete this product on Open Food Facts |
| NS_NOTE_FIBRE | Fibre is not given in the data, so its possible positive effect on the grade could not be counted. |
| NS_NOTE_OLD_FORMULA(x, y) | The package may show D because it can still use the older formula. GreenCart shows the 2023 calculation (E). |
| NS_NOTE_FVL_ESTIMATE | The amount of fruits, vegetables and legumes is not on the label. Open Food Facts estimated it from the ingredient list. (Could, only after Felix confirms the tag) |

### 8.4 Nutrient levels (`levels`, Should)

| Key | Text |
| --- | --- |
| heading / source | Nutrient levels / Per 100 g, from Open Food Facts. |
| row(name, level) | Fat: high · Saturated fat: high · Sugars: high · Salt: low |
| levelNames | low, moderate, high; any other value is shown as given |

Not in this draft: allergens, NOVA, palm oil or vegan text (Nora 5.1, check C6). The allergen disclaimer is reserved for later and is not in the TS file: "Data from Open Food Facts may be incomplete. If you have an allergy, always check the package."

---

## 9. Alternatives (`alternatives`)

| State | Key | Text / example |
| --- | --- | --- |
| all | heading | Greener alternatives |
| all | intro(minGain) | Products from the same category with a Green-Score at least 5 points higher. |
| all | basisNote | Scores in this list are general Green-Scores. Scores for products bought in Belgium may differ. |
| all | currentOnBasis(score) | This product scores 35/100 on the same basis. |
| P8 | P8.live | Looking for greener options |
| P9 | P9.live(n) | 3 greener options found |
| P9 | P9.fewNote(n) | Only 2 products in this category score clearly higher. |
| card | gainChip(gain) / gainAria(gain) | +26 points / 26 points higher on the Green-Score |
| card | whatIsBetter(...) | Scores 26 points higher on the Green-Score, from D to B. Has organic and fair trade labels. |
| card | whatIsBetter, same grade, one label | Scores 7 points higher on the Green-Score, same grade D. Has an organic label. |
| card | flags.notConfirmedBelgium | Not confirmed as sold in Belgium. |
| card | flags.widerCategory(parent) | From the wider category "Sweet spreads". |
| card | nutri.ALT_NS_BETTER(a, o) | Nutri-Score B, compared with C for the current product. |
| card | nutri.ALT_NS_SAME(g) | Same Nutri-Score (E). |
| card | nutri.ALT_NS_ONE_LOWER(a, o) | Nutri-Score D, compared with C for the current product. |
| card | nutri.ALT_NS_UNKNOWN | Nutri-Score not available for this product. |
| card | nutri.ALT_NS_NOT_APPLICABLE | Nutri-Score does not apply to this product. |
| card | nutri.ALT_NS_NO_COMPARISON | (empty: badge only) |
| card | view / viewAria(name) | View / View {name} |
| card | add / addAria(name) | Add to basket / Add {name} to basket |
| card | swap / swapAria(current, alt, units) | Swap in basket / Swap Nutella for Nocciolata original in your basket, keeping 1 unit |
| card | swapped / viewBasket | Swapped / View basket |
| P10 | P10.cannotCompare | We cannot compare this product with others, because it has no Green-Score. |
| P10 | P10.nextStep / offLink / searchLink | You can see what is missing on Open Food Facts, or search for another product. / See this product on Open Food Facts / Search by name |
| P11 | P11.amongHighest(grade, score) | Green-Score C (55/100): one of the highest Green-Scores in this category among the products we found. |
| P11 | P11.none(minGain) | No product we found scores at least 5 points higher. |
| P11 | P11.noCategory / searchLink | We cannot look for alternatives because the category of this product is unknown. / Search by name |
| P12 | P12.title / unavailable / retry | We could not load alternatives right now. / Alternatives are temporarily unavailable. / Try again |

Rationale:
* ALT_NS_BETTER and ALT_NS_ONE_LOWER use the same sentence on purpose: both letters are given and the reader compares them. No warning for lower, no praise for higher (Nora 4.4, Bram N2).
* `whatIsBetter` puts facts side by side and never links them with "because" (Sven 3.6). Only organic and fair trade label groups are named.
* P11 `amongHighest` only when at least 3 other scored products were compared and none scored higher (Otto decision 3); otherwise `none`.
* P10 has no list, no points and no swap (Otto decision 2).

---

## 10. Basket (`basket`)

| State | Key | Text / example |
| --- | --- | --- |
| all | heading | Your basket |
| K1 | K1.title / body / how / button | Your basket is empty / Add products to see their total Green-Score. / Look up a product, then tap Add to basket. / Find a product |
| K2 | summary.label / sublabel | Basket score / Weighted average of the Green-Scores |
| K2 | summary.gradeLine(grade) | Moderate impact |
| K2 | summary.accessible(grade, score) | Basket score C, 52 out of 100 |
| K2 | summary.notOfficial | This is GreenCart's own calculation, not an official Green-Score. |
| K2 | summary.howLink | How is this calculated? |
| K2 | summary.estimateTag / estimateReason | Estimate / Some product scores or weights are estimates. (GC-08 crit. 7) |
| K2 | summary.weightNote(500) | Some weights are estimated (500 g per unit when the pack size is unknown). |
| K7 | K7.coverage(n, m) | Based on 2 of 3 products |
| K7 | K7.lowCoverage | This score is based on less than half of your products. (Sven 4.3, below 50%) |
| K7 | K7.firstUnscoredLink(k) | See which product is not counted / See which products are not counted |
| K6 | K6.title / reason | No basket score yet / None of these products has a Green-Score. |
| CO2 | co2.total(kg, km) | About 9.7 kg CO2e, about as much as driving 51 km in a petrol car. |
| K8 | co2.coverage(k, m) | CO2 based on 2 of 3 products |
| K8 | co2.includesEstimatedWeights | Includes estimated weights. |
| K8 | co2.source | Agribalyse category averages via Open Food Facts. Climate impact only. |
| K8 | co2.none | CO2 estimate not available for these products. |
| 4.5 | biggestImpact(name, kg, share) | Bio-Time accounts for the largest share of the basket's estimated CO2 (about 6.1 kg CO2e, 62%). |
| K9 | K9.title | Biggest basket improvement |
| K9 | K9.text(...) | Swapping Nutella for Nocciolata original, keeping 1 unit, would change the basket score from 52 to about 59 on the Green-Score (grade stays C). |
| K9 | K9.short(...) | Basket score from C 52 to about C 59 |
| K9 | K9.chip(n) | About +7 basket points |
| K9 | K9.swap / swapAria / view(alt) | Swap / Swap Nutella for Nocciolata original, keeping 1 unit / View Nocciolata original |
| K10 | K10.button / progress(i, n) | Check for a better swap / Checking 2 of 4 products |
| K11 | K11.none | No better swap found for these products. |
| K3 | K3.updating | Updating scores |
| K12 | K12.banner / swapDisabled | Showing saved scores. / Checking for a better swap needs an internet connection. |
| K13 | K13.note | Your basket will not be saved in this browser. It works until you close this page. |
| K14 | K14.full(50) | Your basket is full (50 products). Remove a product to add a new one. |
| item | item.listHeading(n) / quantity(units) | Items (3) / 2 units |
| K4 | item.notCounted | No Green-Score, not counted in the basket score |
| K5 | item.weightEstimated(500) / weightInfoAria | Weight estimated (500 g per unit) / How the basket score is calculated |
| item | decreaseAria / increaseAria (name) | Decrease quantity of {name} / Increase quantity of {name} |
| item | minReached | Use Remove to take it out. |
| item | quantityInvalid | Use a whole number from 1 to 99. (GC-07 crit. 3) |
| item | remove / removeAria(name) | Remove / Remove {name} from your basket |

Rationale:
* "Basket score", never "basket Green-Score", because it is our own method (Iris 6.4, Sven D5).
* Best swap title avoids "best" as a product claim. The predicted score is always "about" (Otto decision 7), and the example follows Sven example F (52 C to about 59 C). No CO2 promise (Sven 4.6).
* The swap names both products and the kept quantity (Otto decision 6).

---

## 11. Toasts (`toast`) and live region (`live`)

| Key | Text |
| --- | --- |
| toast.removed(name) | Removed Nutella |
| toast.swapped(current, alt, units) | Swapped Nutella for Nocciolata original, 1 unit kept |
| toast.merged(name) | Merged with the Bio-Time already in your basket |
| toast.undo / viewBasket / closeAria | Undo / View basket / Close message |
| live.searching | Searching |
| live.results(n) / noResults(q) | 12 results / No results for "{q}" |
| live.added(name, n) | Added Nutella to your basket. 3 products in basket. |
| live.removed(name) | Removed Nutella. Undo is available. |
| live.restored(name) | Nutella is back in your basket. |
| live.quantityChanged(name, units, grade, score) | Nutella: 3 units. Basket score C, 54. |
| live.swapped(current, alt, units, grade, score) | Swapped Nutella for Nocciolata original, 1 unit kept. Basket score now C, 59. Undo is available. |
| live.swapUndone | Swap undone |
| live.basketScoreChanged(grade, score) | Basket score now C, 52. / No basket score yet. |
| live.scoresUpdated(grade, score) | Scores updated. Basket score now C, 52. |
| live.alternativesLoading / alternativesFound(n) | Looking for greener options / 3 greener options found |
| live.bestSwapFound / bestSwapNone | Biggest improvement found: swap Nutella for Nocciolata original. / No better swap found for these products. |
| live.offline / backOnline | You are offline. Saved products and your basket still work. / Back online |
| live.rateLimitedStart(s) / retryReady | Lots of requests right now. You can try again in 20 seconds. / You can try again now. |
| live.storageUnavailable / basketFull(50) | Your basket will not be saved in this browser. / Your basket is full (50 products). |
| live.disclaimerDismissed | Notice closed |

Basket messages use one neutral template for rises and drops: no praise, no "oops" (Otto decision 5, Bram).

---

## 12. Global states (`errors`)

Error codes from `shared/contracts.ts` and `src/lib/api.ts`: `rate_limited` to G1; `upstream_unavailable` and `invalid_response` to G2; `network_error` to G3 while offline, otherwise G2; `internal_error` and `method_not_allowed` to G4; `not_found` to P2; `invalid_input` to P3 (product) or S2 (search).

| State | Key | Text |
| --- | --- | --- |
| G1 | title | Lots of requests right now |
| G1 | body(s) | You can try again in 20 seconds. |
| G1 | bodyNoTime | Open Food Facts is busy, please try again in a minute. (GC-12 crit. 2) |
| G1 | retry / ready | Try again / You can try again now. |
| G2 | title / body | Open Food Facts is not responding right now / This is usually short. Please try again in a minute. |
| G2 | cachedNote / savedAgo(t) | Showing saved data. It may be out of date. (GC-12 crit. 4) / Saved 5 minutes ago |
| G2 | retry / barcodeInstead | Try again / Look up a barcode instead |
| G3 | banner / inline | You are offline. Saved products and your basket still work. / This needs an internet connection. We will try again when you are back online. |
| G3 | retry / backOnline | Try again / Back online |
| G4 | title / body | Something went wrong / Please try again. If it keeps happening, go to the start page. |
| G4 | retry / home | Try again / Go to the start page |
| G5 | slow | Still loading. Open Food Facts is slow right now. |
| timeout | title / body / retry | This is taking too long / Open Food Facts may be slow right now. Please try again. / Try again |

Never show raw messages or status codes (Lucas G2). The countdown is factual, with no urgency styling.

## 13. Page not found (`notFoundPage`)

| Key | Text |
| --- | --- |
| title | Page not found |
| body | This page does not exist. The link may have a typo, or the page has moved. |
| backHome / toBasket | Go to the start page / Open your basket |

---

## 14. About the scores (`about`)

`about.title`: About the scores. `about.intro`: GreenCart shows two scores from Open Food Facts and explains them in plain words. Here is what they mean, how we use them, and where their limits are.

`about.build(config)` returns the sections below. Config values: minimum gain 5, default weight 500 g, 0.19 kg CO2e per km, up to 5 alternatives.

### #green-score: The Green-Score
* The Green-Score (formerly Eco-Score) rates the environmental impact of a food product, from A+ (very low impact) to F (very high impact). It is calculated by Open Food Facts, not by GreenCart.
* Table: A+ 90 and above, very low; A 75 to 89, very low; B 60 to 74, low; C 45 to 59, moderate; D 30 to 44, high; E 15 to 29, very high; F below 15, very high.
* Every product starts from the average score of its category, based on life cycle data from Agribalyse. This starting point explains most of the score. Then points are added or taken off: labels (some certified labels, such as organic or fair trade, give a bonus in the Green-Score method); origins and transport; packaging (usually a penalty); biodiversity (ingredients that threaten species, such as palm oil, give a penalty).
* All bonuses together are limited to +25 points. The final score can fall below 0 or above 100; we show it between 0 and 100.
* Where Open Food Facts has a score for products bought in Belgium, we show that one. The transport part depends on the country where you buy the product.
* Estimate: when some information is missing, Open Food Facts uses average values. We then mark the score as an estimate.
* Experimental outside France, with the full quote from Open Food Facts (D1).

### #why-this-score: How we explain a score
The parts and markers, plus Sven's own method choices: impact words for the category average; "No effect" marker; "medium impact" for packaging penalties of 6 to 9; estimate when any data is missing; the sum is only shown when it adds up.

### #alternatives: How we pick greener alternatives
Same category (Belgium first, then no country filter, then a wider category); "greener" means at least 5 points higher; up to 5 products; same comparison basis (general score from search); Nutri-Score at most one grade lower, better Nutri-Score first on ties; labels are listed, never given as the reason.

### #nutri-score: The Nutri-Score
NS_WHAT, NS_HOW, NS_VERSION (plus "The package may still show a letter from the older formula", from Nora 1.4), NS_NOT_APPLICABLE plus unknown handling, never combined with the Green-Score, NS_SOURCE and NS_DISCLAIMER.

### #basket-method: How the basket score works
Our own calculation, not an official Green-Score. Weighted by pack weight times units; only scored products; coverage always shown, with a caution below half; default weight 500 g per unit, flagged; ml counted as grams; grade from the rounded score. Worked example: (35 × 400 + 61 × 800) ÷ 1,200 = 52, grade C (Sven example F).

### #co2: The CO2 estimate
kg CO2e from the Agribalyse category average, not measured for the product, not changed by bonuses; climate only (the Green-Score looks at more, such as water, land use and biodiversity); car comparison about 0.19 kg CO2e per km, derived from OFF's example (911 g CO2e shown as 4.7 km), rough; basket CO2 adds up products with CO2 data and says how many.

### #data-and-licenses: Data and licenses
Open Food Facts, built by volunteers, may be incomplete or wrong, check the package; ODbL, DbCL, CC BY-SA; product pages link to OFF; independent, not endorsed.

### #privacy: Your privacy
No accounts. The basket stays in this browser's local storage and is not sent to us. We store that you closed the Green-Score notice. The only things sent from your device are the barcodes and search words you look up, through our server to Open Food Facts. How to clear the basket.

---

## 15. Review status

| Part | Reviewer | Status |
| --- | --- | --- |
| Section 7 and About #green-score, #why-this-score, #alternatives, #basket-method, #co2 | Sven | to review |
| Section 8, Nutri-Score lines in section 9, About #nutri-score; **grade descriptors A to E** | Nora | to review |
| Footer, disclaimers, About #data-and-licenses and #privacy | Leonie | to review |
| Teaser, cards, best swap, live messages | Bram | to review (his copy list in nudge-review.md was applied) |
| Marker text, accessible names, live region | Aria | to review |
