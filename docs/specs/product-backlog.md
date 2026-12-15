# GreenCart product backlog (first draft PoC)

Owner: Priya (product-strategist). Status: first draft, 2026-12-15.
Sources: `CLAUDE.md`, `docs/07-greencart-build-plan.md` (main), `docs/09-agent-team-roles-and-skills.md` section 1, docs `02` to `06`.
Every Open Food Facts (OFF) field or endpoint named here comes from docs 01 to 07. Where a fact is uncertain, the story is marked **RISKY**.

## 1. Product goal

Help a shopper in Belgium understand, in one screen, how green and how healthy a grocery product is, why it scores that way, and which product from the same category is a greener choice, then show the effect on a whole basket.

Value proposition: Yuka and the official OFF app show scores. GreenCart coaches: a plain language "why", a greener swap from the same category and a weighted basket score.

## 2. Personas

| Persona | Who | Goal | Main stories |
| --- | --- | --- | --- |
| Lotte, the curious shopper | Student in Ghent, 21, shops weekly on a tight budget, knows the Nutri-Score but not the Green-Score | Find out quickly whether a product is good for the planet and why | GC-01 to GC-06, GC-11 |
| Jonas, the planner | Young professional in Brussels, 27, already cares about the climate, plans a weekly basket | Swap to greener products and see the basket total improve | GC-07 to GC-10 |

## 3. Milestones

| Milestone | Content | Stories |
| --- | --- | --- |
| M1 Barcode and scores | Barcode entry, product lookup, Green-Score and Nutri-Score badges, attribution, resilience | GC-01, GC-02, GC-03, GC-04, GC-11, GC-12 |
| M2 Explanation and alternatives | "Why this score" panel, 3 to 5 greener alternatives | GC-05, GC-06 |
| M3 Basket and name search | localStorage basket, weighted score, coverage, CO2, name search on submit | GC-07, GC-08, GC-09, GC-10 |
| M4 Polish and deploy | Deployable on Netlify, quality gates, Should items if time allows | GC-13, then Should items |

Order follows doc 07 section 7: core loop first, then alternatives, basket, name search, extras.

## 4. Success metrics for the demo

| # | Metric | Target | How measured |
| --- | --- | --- | --- |
| SM1 | Time from submitting a barcode to seeing both scores, warm cache | Under 2 seconds | Playwright timing on the deploy preview for the 4 real test barcodes in doc 07 section 9 |
| SM2 | Alternatives found for the demo product | At least 3 greener alternatives for Nutella (3017624010701) | E2E test and manual demo run |
| SM3 | Explanation traceability | 100% of explanation lines map to a field in `environmental_score_data` | QA review of the explanation for the test barcodes |
| SM4 | Find a greener swap | 4 of 5 usability participants find a greener alternative and add it to the basket within 30 seconds from the product view | Usability test, task 3 in the `running-usability-tests` skill |
| SM5 | Stable demo | 0 unhandled errors and 0 OFF rate limit errors during a 10 minute scripted demo | Browser console and function logs during a rehearsal |

## 5. Shared definitions (used by many stories)

* **Valid barcode:** after removing spaces, only digits, length 8 to 14 (doc 07 section 3.1).
* **Known Green-Score:** `environmental_score_grade` (v3.6) or `ecoscore_grade` (v2) is one of `a+`, `a-plus`, `a`, `b`, `c`, `d`, `e`, `f`. Any other value (`unknown`, `not-applicable`, missing, null) means no score (doc 04).
* **Displayed Green-Score:** the Belgian score `environmental_score_data.scores.be` and grade `grades.be` when present, otherwise `environmental_score_score` and `environmental_score_grade`.
* **Known Nutri-Score:** `nutriscore_grade` is one of `a` to `e`. `unknown`, `not-applicable`, missing or null means no grade (doc 05).
* **Estimated score:** `environmental_score_data.missing_data_warning` equals 1.
* **Grade thresholds:** A+ 90 and above, A 75 to 89, B 60 to 74, C 45 to 59, D 30 to 44, E 15 to 29, F below 15.
* **Default weight:** 500 g per unit when `product_quantity` is missing (doc 07 section 3.6; to be confirmed by Sven, see open questions).
* **Test fixtures:** QA uses the real responses in `docs/samples/` and the barcodes in doc 07 section 9.

## 6. Must stories (first draft)

### GC-01 Enter a barcode
Priority: Must. Size: S. Milestone: M1.
As Lotte, I want to type a barcode, so that I can look up the product in my hand without a camera.

Acceptance criteria:
1. Given the barcode field, when I type `3017624010701` and press Enter or the submit button, then a product lookup starts and a loading state is shown.
2. Given the input `3017 6240 10701`, when I submit, then the spaces are removed and the lookup uses `3017624010701`.
3. Given the input `12345` (fewer than 8 digits) or `123456789012345` (more than 14 digits), when I submit, then an inline message says the barcode must have 8 to 14 digits and **no request** is sent to the proxy.
4. Given the input `30176abc10701`, when I submit, then an inline message says only digits are allowed and no request is sent.
5. Given an empty field, when I submit, then nothing is requested and the field shows a hint.
6. Given any validation message, then it is announced to screen readers and linked to the field.

Edge cases: invalid barcode (criteria 3 to 5). Camera scanning is GC-20 (Could).
Depends on: none.

### GC-02 See the product found by barcode
Priority: Must. Size: M. Milestone: M1.
As Lotte, I want to see which product the barcode belongs to, so that I know I am looking at the right item.

Acceptance criteria:
1. Given barcode `3017624010701`, when the lookup succeeds, then I see the product name, brand, quantity text (for example "400 g") and the front image when `image_front_small_url` exists.
2. Given a product without `image_front_small_url`, when the result loads, then a neutral placeholder is shown and the layout does not break.
3. Given barcode `0000000000017`, when OFF answers 404 with `result.id = product_not_found`, then a "product not found" state appears with: the barcode I typed, a suggestion to check the digits, and a link to add the product on Open Food Facts. No error page, no crash.
4. Given a not found result, when I look up the same barcode again within 3 hours, then the proxy answers from its cache without calling OFF (doc 07 section 5).
5. Given a found product, when I look it up again within 24 hours, then the proxy answers from its cache without calling OFF.
6. Given any product view, then a link "View on Open Food Facts" opens `https://world.openfoodfacts.org/product/{code}`.
7. Given product name or brand text from OFF that contains HTML or script, when it is shown, then it is rendered as plain text.

Edge cases: not found 404, non food barcode (OFF answers not found; same state as criterion 3), missing image, missing name (show "Unnamed product" plus the barcode).
Depends on: GC-01, GC-12, architect's proxy design.

### GC-03 See the Green-Score
Priority: Must. Size: M. Milestone: M1.
As Lotte, I want to see the Green-Score of a product, so that I know its environmental impact at a glance.

Acceptance criteria:
1. Given Nutella (`3017624010701`), when the product loads, then the Green-Score shows grade D and score 35.
2. Given Bio-Time (`5400141101607`), when the product loads, then the Green-Score shows grade B and score 61.
3. Given a product where `environmental_score_data.scores.be` exists, then the displayed score and grade are the Belgian ones, not the world ones.
4. Given a grade of `a+` or `a-plus`, then the A+ grade is shown in both cases.
5. Given a grade `unknown`, `not-applicable`, missing or null, then a grey "unknown" Green-Score is shown with a reason taken from `states_tags` / `misc_tags` following the table in doc 04 ("When there is no Green-Score"), and the next step "See this product on Open Food Facts".
6. Given `missing_data_warning = 1`, then the score is clearly marked as an estimate next to the grade.
7. Given any Green-Score, then the grade is also given as text (not only by colour) and has an accessible name such as "Green-Score D, score 35 out of 100".
8. Given a score above 100 or below 0, then the displayed number is clamped to 0 to 100 (doc 04).

Edge cases: no score / unknown (5), estimated (6), A+ spelling (4), out of range score (8).
Depends on: GC-02. Wording of reasons: Wren (ux-writer) using Sven's (sustainability-analyst) spec.

### GC-04 See the Nutri-Score
Priority: Must. Size: S. Milestone: M1.
As Lotte, I want to see the Nutri-Score next to the Green-Score, so that I can weigh planet and health together.

Acceptance criteria:
1. Given Nutella, when the product loads, then the Nutri-Score shows grade E using the official OFF Nutri-Score asset.
2. Given Bio-Time (`nutriscore_grade = unknown`), then an "unknown" Nutri-Score is shown with a reason from `states_tags` / `misc_tags` following the table in doc 05 ("Missing Nutri-Score").
3. Given `nutriscore_grade = not-applicable`, then the "not applicable" asset is shown with a short reason (exempt category).
4. Given any Nutri-Score, then the grade is available as text for screen readers, not only as an image.
5. The Nutri-Score is never used to shame a product (copy checked against Nora's nutrition spec).

Edge cases: unknown (2), not applicable (3).
Depends on: GC-02, Nora's (nutrition-expert) spec.

### GC-05 Understand why the product scores this way
Priority: Must. Size: L. Milestone: M2.
As Lotte, I want a plain language explanation of the Green-Score, so that I understand what makes this product better or worse.

Acceptance criteria:
1. Given a product with a known Green-Score, when I open "Why this score", then I see up to 7 parts in this order: category baseline, ingredients and farming (labels), origins and transport, packaging, biodiversity (palm oil / threatened species), total, CO2.
2. Each part is built only from these fields: `environmental_score_data.agribalyse` (`score`, `name_en`, `co2_total`, `co2_agriculture`, `co2_processing`, `co2_packaging`, `co2_transportation`, `co2_distribution`), `adjustments.production_system`, `adjustments.origins_of_ingredients`, `adjustments.packaging`, `adjustments.threatened_species`, `missing`, `missing_data_warning`, and `product_quantity`. Sentence rules follow the mapping table in doc 04, worded by Wren and checked by Sven.
3. Given Nutella, then the explanation shows: baseline "Chocolate spread with hazelnuts" 42; no environmental label (0); origins unknown, penalty 5; packaging glass jar, penalty 2; no palm oil (0); total 42 plus 0 minus 5 minus 2 plus 0 equals 35, grade D.
4. Given Bio-Time, then the labels part shows a bonus of 20 and names the organic and fair trade labels.
5. Given `adjustments.threatened_species.value` below 0, then the biodiversity part names the ingredient (for example palm oil) and the penalty of 10.
6. Given `origins_of_ingredients.warning = origins_are_100_percent_unknown`, then the origins part says the origin is unknown and a default penalty was applied.
7. Given `packaging.warning` is present, then the packaging part says the packaging information is incomplete.
8. Each part shows whether it helped, hurt or is unknown using an icon **and** a text label (not colour or icon alone).
9. Given `agribalyse.co2_total` and `product_quantity`, then the CO2 part shows CO2 for the pack, rounded to one decimal (Nutella 400 g: 9.11 × 0.4 = about 3.6 kg CO2e).
10. Given `product_quantity` is missing, then the CO2 part shows CO2 per kg only and says the pack size is unknown.
11. Given `agribalyse` is missing, then the baseline and CO2 parts say "no category data available" instead of showing 0.
12. Given an estimated score, then the explanation starts with one sentence that the score is an estimate because some information was missing, listing the missing inputs from `environmental_score_data.missing`.
13. Given the product has no Green-Score, then no explanation parts are shown; the reason from GC-03 criterion 5 is shown instead.
14. Given the explanation is open, then the experimental disclaimer (GC-11) is visible or one tap away.

Edge cases: estimated (12), missing `product_quantity` (10), missing agribalyse (11), no score (13).
Depends on: GC-03, Sven's sustainability spec (explanation rules), Wren's copy.

### GC-06 Get 3 to 5 greener alternatives
Priority: Must. Size: L. Milestone: M2. **RISKY** (search restrictions, see doc 03 live findings).
As Lotte, I want 3 to 5 greener products from the same category, so that I can make a better choice without searching myself.

Acceptance criteria:
1. Given a product view, when the alternatives load, then one request goes to `/api/v2/search` with one `en:` category from the product's `categories_tags`, `countries_tags=en:belgium`, a `fields=` list and `page_size` up to 50. No OR (`|`) filters and no Green-Score tag filters are used.
2. The category is the most specific useful `en:` tag; tags that are not `en:` (for example `fr:pates-a-tartiner`, `de:Other`) and very general tags are skipped (doc 03).
3. Results are filtered in our code: has a numeric `ecoscore_score`, not the same `code`, score strictly higher than the current product's score. Sorted by Green-Score descending, ties broken by better Nutri-Score.
4. Duplicates with the same normalised product name and brand appear only once.
5. Given Nutella, then at least 3 alternatives are shown and each has a higher Green-Score than 35 (expected to include Bio-Time B 61 and Oxfam Choco nut C 50).
6. Each alternative shows name, brand, Green-Score grade, Nutri-Score grade and what is better, for example "+26 points" and labels the alternative has that the current product lacks (from `labels_tags`).
7. Given fewer than 3 results, then the search is retried without the country filter, then with the parent category; at most 3 search requests per product view.
8. Given 1 or 2 results after all fallbacks, then those are shown with a note that few greener products were found.
9. Given 0 results, then an empty state says no greener product was found in this category, with no fake suggestions.
10. Given the current product is already the best in its results, then a positive message is shown ("one of the greenest in this category") instead of a list.
11. Given the current product has no Green-Score, then up to 5 products from the category with the highest known Green-Score are shown, labelled as "well rated in this category" and without a "+N points" comparison.
12. Given the same category was searched within 24 hours, then the proxy answers from cache (key per category and country).
13. Given search answers HTTP 503 with an HTML page or a non JSON content type, then "alternatives are temporarily unavailable" is shown, the rest of the product view keeps working, and the request is not retried in a loop.
14. Selecting an alternative opens its product view (GC-02).

Edge cases: few or no results (8, 9), unscored product (11), search unavailable (13), weird categories (2), duplicates (4).
Risk: v2 search returns the world `ecoscore_score`, while the product view shows the Belgian score when available. See open question Q3.
Depends on: GC-02, GC-03, Felix's (off-data-engineer) client, Bram's (behavioral-economist) framing advice.

### GC-07 Keep a basket
Priority: Must. Size: M. Milestone: M3.
As Jonas, I want to add products to a basket that stays on my device, so that I can build my weekly shop without an account.

Acceptance criteria:
1. Given a product view (current product or an alternative), when I press "Add to basket", then the item is added with quantity 1 and I get a confirmation that is announced to screen readers.
2. Given the product is already in the basket, when I add it again, then its quantity goes up by 1 instead of creating a second line.
3. Given the basket, when I change an item's quantity, then whole numbers from 1 to 99 are accepted; other values are rejected with a message.
4. Given the basket, when I remove an item, then it disappears and the totals update.
5. Given items in the basket, when I reload the page or come back later on the same browser, then the basket is restored from `localStorage`.
6. Only the barcode and quantity (and, if the architect chooses, cached display data) are stored; no personal data.
7. Given `localStorage` contains invalid or corrupted basket data, when the app starts, then the basket starts empty and the app does not crash.
8. Given `localStorage` is not available (for example private mode restrictions), then the basket still works for the session and a short note says it will not be saved.
9. Given an empty basket, then an empty state explains how to add products.

Edge cases: corrupted storage (7), storage unavailable (8), empty (9).
Depends on: GC-02. Privacy check by Leonie (legal-privacy-advisor).

### GC-08 See the basket Green-Score and coverage
Priority: Must. Size: M. Milestone: M3.
As Jonas, I want one weighted Green-Score for my basket and to know how many products it covers, so that I can judge my whole shop honestly.

Acceptance criteria:
1. Weight per item = `product_quantity` (in g or ml) × quantity. Basket score = sum of (displayed Green-Score × weight) divided by sum of weights, over items **with** a known Green-Score only. The score is rounded to a whole number (half up), then the grade is taken from the thresholds in section 5.
2. Given Nutella × 1 (400 g, 35) and Bio-Time × 1 (400 g, 61), then the basket score is 48, grade C.
3. Given Nutella × 2 (800 g, 35) and a scored product of 70 without `product_quantity` × 1, then the second item uses the default weight of 500 g, the basket score is 48 (63000 / 1300 = 48.46), grade C, and that item is flagged "weight estimated".
4. Given 3 items of which 1 has no Green-Score, then the coverage reads "based on 2 of 3 products" and the unscored item is listed as not counted.
5. Given only items without a Green-Score, then no basket grade is shown; the coverage reads "based on 0 of N products" with an explanation.
6. Given any change (add, remove, quantity), then the score, grade and coverage update without a page reload.
7. Given at least one estimated item score or estimated weight, then the basket score is marked as an estimate.
8. An "About the scores" page explains the weighting method in plain language (doc 07 section 3.6).

Edge cases: missing `product_quantity` (3), no score (4, 5), estimated (7).
Depends on: GC-07, GC-03, Sven's sign off on the method and default weight.

### GC-09 See the basket CO2 estimate
Priority: Must. Size: S. Milestone: M3.
As Jonas, I want an estimated CO2 total for my basket, so that I get a concrete sense of its climate impact.

Acceptance criteria:
1. Basket CO2 = sum of (`agribalyse.co2_total` in kg CO2e per kg × weight in kg) over items that have `co2_total`. Shown rounded to one decimal as "about X kg CO2e".
2. Given Nutella × 1 (400 g), then the basket CO2 reads about 3.6 kg CO2e.
3. Given an item without `co2_total`, then it is left out of the CO2 total and the CO2 coverage reads "CO2 based on X of Y products".
4. Given an item with the default weight, then it is included and the CO2 total is marked as an estimate.
5. The CO2 total is always labelled as an estimate based on category averages (wording checked by Sven).

Edge cases: missing CO2 data (3), missing quantity (4).
Depends on: GC-08. Risk for Ada and Felix: `co2_total` comes from the v3.6 product read, not from search results, so every basket item needs a (cached) product read.

### GC-10 Search a product by name
Priority: Must. Size: M. Milestone: M3. **RISKY** (legacy endpoint, "not recommended for new integrations", doc 03).
As Lotte, I want to search by product name, so that I can find a product when I do not have the barcode.

Acceptance criteria:
1. Given the search field, when I type, then **no** request is sent; a request is sent only on Enter or the search button.
2. Given an empty query or only spaces, when I submit, then nothing is requested and a hint is shown.
3. Given the query "hazelnut spread", when I submit, then one request goes through the proxy to `/cgi/search.pl` with `search_terms`, `search_simple=1`, `action=process`, `json=1`, a `page_size` of at most 20 and a `fields=` list.
4. Given results, then a list shows for each: name, brand, Green-Score grade (or unknown) and Nutri-Score grade (or unknown), using `ecoscore_grade` and `nutriscore_grade`.
5. Given a result, when I select it, then its product view opens (GC-02).
6. Given 0 results, then an empty state suggests other words or entering the barcode.
7. Given the same normalised query (trimmed, lower case) within 24 hours, then the proxy answers from cache.
8. Given search answers 503, 429, HTML or non JSON, then "search is temporarily unavailable, try the barcode instead" is shown, with no retry loop.
9. Given I submit several searches quickly, then the proxy never exceeds the search budget (8 per minute, doc 07 section 5); excess requests get the rate limited message from GC-12.

Edge cases: empty query (2), no results (6), search unavailable (8), rate limited (9).
Depends on: GC-02, GC-12.

### GC-11 Credit Open Food Facts and show the disclaimers
Priority: Must. Size: S. Milestone: M1.
As Lotte, I want to know where the data comes from and how reliable it is, so that I can trust the app for what it is.

Acceptance criteria:
1. Given any screen, then a footer credits Open Food Facts with a link to https://world.openfoodfacts.org and names the licenses: ODbL for the database, DbCL for contents, CC BY-SA for images (doc 06).
2. Given a product view, then it links to that product's page on Open Food Facts (GC-02 criterion 6).
3. Given my first visit, then a short notice says the Green-Score was developed for France, is experimental in other countries such as Belgium and its formula can change. It can be dismissed and does not come back on later visits.
4. Given any visit, then the same disclaimer is always available on the "About the scores" page, reachable from every screen.
5. Given the "About the scores" page, then it also says the data is crowdsourced and may be incomplete or wrong, and explains what "estimate" means.
6. Final wording is approved by Leonie (legal-privacy-advisor).

Edge cases: dismissal state stored in `localStorage`; if storage is unavailable the notice shows each visit.
Depends on: Leonie's legal spec, Wren's copy.

### GC-12 Stay useful when Open Food Facts is slow, limited or down
Priority: Must. Size: M. Milestone: M1.
As Lotte, I want clear messages when data cannot be loaded, so that I am never stuck on a broken screen.

Acceptance criteria:
1. Every call to OFF goes through the Netlify Function proxy, which sends a custom User-Agent and asks only for the needed `fields`.
2. Given OFF answers 429 or 5xx, then the proxy retries at most 3 times with growing delays; if it still fails, the user sees "Open Food Facts is busy, please try again in a minute" with a retry button.
3. Given OFF answers with HTML or any non JSON content type, then the proxy does not parse it as JSON, does not retry in a loop, and returns an "unavailable" error the frontend can show.
4. Given a cached copy exists, when OFF fails, then the cached data is shown with a note that it may be outdated.
5. Given the proxy's own budget (12 product reads, 8 searches per minute) is used up, then new requests get a "rate limited" answer instead of being sent to OFF.
6. Given the network is offline, then the user sees an offline message and any basket data stays visible.
7. Given a request takes longer than the architect's timeout, then a timeout message is shown, not an endless spinner.
8. The proxy only accepts our own routes and validated input (digits for barcodes, a length limit for queries); it never forwards arbitrary URLs.

Edge cases: rate limited (2, 5), OFF down (2, 4), HTML 503 (3), offline (6), timeout (7).
Depends on: Ada's (solution-architect) error model, Felix's client, Sam's (security-engineer) review.

### GC-13 Ready to deploy on Netlify
Priority: Must. Size: S. Milestone: M4.
As the product owner, I want the app ready for Netlify, so that I can deploy it myself and show the demo.

Acceptance criteria:
1. Given a clean clone, when the documented install and build commands run, then the build succeeds and produces the publish folder named in `netlify.toml`.
2. `netlify.toml` defines the build command, publish folder, functions folder and the redirects for the internal API routes and the SPA fallback.
3. The README has step by step manual deploy instructions (connect the repo in Netlify, deploy preview first, then production). The team does not connect to Netlify itself.
4. No secrets are committed; any configurable value (for example the contact in the User-Agent) is read from an environment variable documented in the README.
5. Given the deploy preview, then the 4 real test barcodes from doc 07 section 9 work end to end.

Depends on: Nina (netlify-expert), Tess (tech-writer).

## 7. Should stories (only if Musts are done)

| ID | Story | Size | Note |
| --- | --- | --- | --- |
| GC-14 | As Jonas, I want the basket to show the best swap (the item whose top alternative would raise the basket score most), so that I know what to change first. | M | Doc 07 section 3.6. AC: given Nutella in the basket, the best swap names Bio-Time and the new basket score. |
| GC-15 | As Jonas, I want to swap an item for an alternative in one action, keeping the quantity, so that improving is easy. | S | Basket score must visibly update. Ethics check by Bram. |
| GC-16 | As Jonas, I want the CO2 total compared to kilometres by petrol car, so that the number means something. | S | Doc 07: about 0.19 kg CO2e per km. Needs Sven's sign off. |
| GC-17 | As a presenter, I want a demo dataset of cached responses, so that the demo works even if OFF is down. | M | Doc 07 section 5. Must respect ODbL share alike. |

## 8. Could stories

| ID | Story | Size | Note |
| --- | --- | --- | --- |
| GC-18 | GS1 check digit warning on typed barcodes (warning only, never a block). | S | Doc 02. |
| GC-19 | Prefer Belgian products in name search with the legacy country tag filter. | S | RISKY: "test before relying on it" (doc 07 section 3.2). |
| GC-20 | Camera barcode scanning with a "type barcode manually" fallback. | L | Doc 07 section 3.1. Product owner: not needed now. |
| GC-21 | Basket average Nutri-Score as a second number. | S | Needs Nora's method. |
| GC-22 | Refresh the whole basket with one batch `/api/v2/search?code=a,b,c` call. | S | Doc 07 section 3.6. v2 field names. |
| GC-23 | Show allergens and palm oil status with a "not a medical guarantee" note. | M | Needs Nora and Leonie. |

## 9. Out of scope for the first draft (Won't, PoC)

* User accounts, login, syncing the basket across devices.
* Writing or editing data on Open Food Facts.
* Native mobile apps.
* Payments, prices, store availability.
* Search as you type and autocomplete (forbidden by OFF rate rules).
* Search-a-licious (not tested, doc 07 section 8).
* OR filters or Green-Score tag filters in search (blocked live, doc 03).
* Dutch and French interface (`lc=nl` / `fr`); English only in the first draft.
* Personal preferences (vegan, nut free) via product attributes.
* OFF knowledge panels as the explanation source.
* Social comparisons ("most shoppers choose ..."); we have no real data for them.
* Connecting to or deploying on Netlify on the user's behalf.

## 10. Definition of done (every Must story)

1. All acceptance criteria pass and are covered by tests: Vitest unit tests for scoring, mapping and validation; function tests with MSW using `docs/samples/` fixtures; Playwright end to end tests for GC-01, GC-02, GC-05, GC-06, GC-07, GC-08 and GC-10.
2. Every state is handled where relevant: loading, success, empty, not found, no score, estimate, rate limited or unavailable, offline, error.
3. **QA sign off** (Quinn): test report in `docs/reports/qa-<date>.md`, no open severity 4 or 3 bugs.
4. **Security sign off** (Sam): no open proxy, input validated on the server, OFF text rendered as plain text, no secrets in the repo, security headers set.
5. **Accessibility sign off** (Aria): WCAG 2.2 AA; axe shows 0 serious or critical issues; full keyboard path with visible focus; grades readable without colour; live regions for results and basket updates; target size at least 24 by 24 px; text contrast holds on glass surfaces; `prefers-reduced-motion` turns off non essential motion.
6. Every user facing sustainability or health claim is checked against Sven's or Nora's spec; attribution and disclaimers approved by Leonie.
7. No invented OFF fields or endpoints (checked against docs 01 to 07).
8. User facing text and documentation contain no dashes used as punctuation.
9. The deploy preview build succeeds (GC-13).

## 11. Open questions

* Q1 (Sven): is 500 g the right default weight for items without `product_quantity`? Should default weight items be included in the CO2 total (current draft: yes, flagged as estimate)?
* Q2 (product owner): is English only acceptable for the first draft?
* Q3 (Felix, Sven): alternatives from v2 search carry the world `ecoscore_score`, while the product view shows the Belgian score. Should "greener" compare world score to world score (proposed, like with like) and should the "+N points" use the world numbers?
* Q4 (Bram, Lucas): when a product has no Green-Score, is "well rated in this category" (GC-06 criterion 11) the right fallback, or should we show no alternatives?
