# GreenCart UX flows, states and micro interactions (first draft)

Owner: Lucas (ux-cx-designer). Status: draft 1, 2026-12-15.
Scope: behaviour, structure, states, motion and focus. Visual styling belongs to Iris (`docs/specs/ui-visual-spec.md`), final copy to Wren, nudge strategy to Bram, scoring rules to Sven (`green-score-rules.md`) and Nora (`nutrition-rules.md`), API and error model to Ada (`architecture.md`).

All text in "quotes" marked (placeholder) is placeholder copy for Wren. Sentences about sustainability or health are only intents; the real wording must come from Sven's and Nora's rules.

Sources used: `CLAUDE.md`, `docs/07-greencart-build-plan.md`, `docs/04-green-score.md` (grades, missing data messages, disclaimer), `docs/05-nutri-score-and-health-data.md` (missing Nutri-Score), `docs/06-rate-limits-polite-use-and-license.md` (limits, attribution, disclaimers), `docs/02-product-lookup-by-barcode.md` (404 handling), `docs/official-docs/tutorials_scanning-barcodes.md`. The parallel specs (backlog, green score rules, nutrition rules, architecture, UI visual spec) did not exist yet when this draft was written; section 11 lists what must be aligned.

---

## 1. Design principles

1. **In the shop first.** One handed use on a phone, in a hurry, in bright light, on a weak connection. Primary actions sit within thumb reach, targets are at least 44 by 44 CSS px, nothing important depends on hover.
2. **Answer first, details on tap.** The first screen of a product shows the grade, the number and one sentence. The full "why" opens on request (progressive disclosure).
3. **Never a dead end.** Every empty, missing or error state offers a next step (search again, try the barcode, open on Open Food Facts, see alternatives, retry).
4. **Honest data.** Unknown is shown as unknown with a reason, estimates are labelled as estimates, coverage is always visible in the basket.
5. **Calm motion.** Motion explains a change (score revealed, item added, swap done, basket improved). Nothing loops, nothing bounces for attention, nothing blocks input. Every animation has a reduced motion variant.
6. **Budget aware.** No search as you type, no automatic retries in a loop, cached data stays on screen when the network fails (15 product reads and 10 searches per minute per IP, doc 06).

---

## 2. Information architecture

### 2.1 Views and routes

Single page app with client side routing (React Router or equivalent, Ada decides). The URL holds everything needed to restore a view, so back and forward buttons, reloads and shared links work.

| Route | View | Page title (placeholder) | Main content |
| --- | --- | --- | --- |
| `/` | Home | "GreenCart: check a product" | Name search form, barcode form, basket teaser (if basket not empty), first visit disclaimer banner |
| `/search?q={query}` | Search results | "Results for {query} · GreenCart" | Search form prefilled, result list, optional sort control |
| `/product/{code}` | Product | "{product name} · GreenCart" | Header, scores, add to basket, why this score, alternatives, data source |
| `/basket` | Basket | "Your basket · GreenCart" | Basket summary (score, coverage, CO2, best swap), item list |
| `/about` | About the scores | "About the scores · GreenCart" | Sections with anchors: `#green-score`, `#nutri-score`, `#basket-method`, `#data-and-licenses`, `#privacy` |
| anything else | Page not found | "Page not found · GreenCart" | Short message, links to Home and Basket |

Rules:
* `{code}` in the product URL is the cleaned barcode (digits only, spaces removed). The client does not pad or normalise further; the OFF server normalises barcodes itself (scanning tutorial, step 3.1).
* `{query}` is the trimmed query as typed, URL encoded. Normalisation for the cache key is the proxy's job.
* A product route with a code that fails validation (for example `/product/abc`) shows the "invalid barcode" state of the product view without calling the API.

### 2.2 Navigation

* **App shell** on every view: skip link "Skip to main content" (placeholder), header, `<main id="main">`, footer, one global live region (see 2.4), one toast slot.
* **Header (all widths):** GreenCart wordmark linking to `/`; on widths of 640 px and more the header also holds the links Search, Basket (with item count) and About.
* **Bottom bar (below 640 px):** three items within thumb reach: Search (`/`), Basket (`/basket`, with a count badge), About (`/about`). The current item has `aria-current="page"`. The bar is not shown above 640 px. The bar must never cover focused elements (WCAG 2.4.11): `main` gets bottom padding equal to the bar height and focused elements scroll into view above it.
* **Basket count badge:** number of distinct products (not units). Hidden when 0. Its accessible name is part of the link: "Basket, 3 products" (placeholder).
* **Back:** the browser back button is the only back mechanism; no custom back arrows that diverge from history. On Search results and Product a small text link "Back to results" (placeholder) appears only when the user arrived from a results page in this session (uses history, same as browser back).

### 2.3 Disclaimers and attribution: where they live

| Element | Where | Behaviour |
| --- | --- | --- |
| **Attribution footer** | Global footer on every view | Always visible at the end of the page. Intent: product data from Open Food Facts, link to https://openfoodfacts.org, ODbL for the database, DbCL for contents, images CC BY-SA (doc 06). Link "About the data" to `/about#data-and-licenses`. |
| **Product source link** | Product view, last section "Data source" | Link "View this product on Open Food Facts" to `https://world.openfoodfacts.org/product/{code}` (doc 06 recommends linking the product page when showing data about one product). Opens in a new tab with a visible "opens in new tab" hint. Also: "Data is added by volunteers and may be incomplete or wrong" (placeholder, doc 06 disclaimer 3). |
| **Green-Score experimental note, inline** | Product view, directly under the Green-Score block; Basket view, directly under the basket score | Always visible, one short line plus link "About the scores" to `/about#green-score`. Intent: the Green-Score was developed for France and is experimental in other countries such as Belgium (doc 04, doc 06). Not dismissible. |
| **First visit disclaimer banner** | Home, Product and Basket, top of `main`, until dismissed | Non modal banner (not a dialog, it must not block a shopper). Short version of the same message plus "Got it" button and "Learn more" link. Dismissal stored in `localStorage` (`gc.disclaimerSeen = "1"`). If `localStorage` is unavailable the banner simply shows each visit. |
| **About the scores page** | `/about` | Full disclaimer text (OFF's own sentence, doc 04), grade table A+ to F, how the explanation is built, basket method (weighted average, coverage, default weight, CO2 comparison), data and licenses, privacy note "your basket stays on this device". |
| **Estimate label** | Next to any score computed with missing data | See state P5. |

### 2.4 Global live region and toasts

* One visually hidden `<div role="status" aria-live="polite" aria-atomic="true">` in the app shell. All status messages (added, removed, swapped, quantity changed, results loaded, basket score changed) are written there, never only shown by motion.
* Write a new message by clearing the region and setting the text 50 ms later, so repeated identical messages are announced again.
* Errors in forms do **not** use the live region; they use `aria-invalid` and `aria-describedby` on the field and focus stays on or returns to the field.
* Toasts: one visible at a time; a new toast replaces the old one. The toast is a plain container (not a live region itself, to avoid double announcements); its text is sent to the global region. Toasts never take focus. Auto dismiss after 8 s, paused while hovered or while focus is inside it. `Escape` dismisses it when focus is inside. On mobile the toast sits above the bottom bar.

---

## 3. Journeys

Persona context: the curious shopper (quick check), the swapper (wants a better option), the planner (builds a weekly basket). All journeys start on a phone, standing in an aisle.

### 3.1 Journey A: search by name, on submit, to a product

| Step | User goal | Action | Screen and state | Focus and announcement | Pain point and opportunity |
| --- | --- | --- | --- | --- | --- |
| A1 | Find a product without a barcode handy | Opens GreenCart | Home, idle | Focus on page start; skip link first | Two forms could confuse: label each clearly, name search first |
| A2 | Type a name | Types "hazelnut spread" | Home, typing (no request) | No announcements while typing | No search as you type (rate limits); the button invites the submit |
| A3 | Search | Presses Enter or "Search" | Navigates to `/search?q=hazelnut%20spread`, Results loading (skeleton rows) | Focus moves to the results `h1` ("Results for hazelnut spread"); live region "Searching" (placeholder) only if loading lasts more than 1 s | Feedback within 100 ms: button press state and skeleton |
| A4 | Scan the list | Scrolls the list | Results | Live region "20 results" (placeholder) when loaded | Small grade badges per row let the user compare without opening each product |
| A5 | Open a product | Taps a row | Navigates to `/product/{code}`, Product loading | Focus moves to the product `h1` | Back returns to the same scroll position and focuses the row that was opened |
| A6 | Understand the score | Reads the scores block | Product, loaded | Live region summary: "{name}, Green-Score D, 35 out of 100, Nutri-Score E" (placeholder) | Moment that matters: grade and one sentence within the first screen |

Branches: empty query (S2), no results (R3), search unavailable (G2), rate limited (G1), offline (G3).

### 3.2 Journey B: typed barcode to a product

| Step | User goal | Action | Screen and state | Focus and announcement | Pain point and opportunity |
| --- | --- | --- | --- | --- | --- |
| B1 | Check the product in hand | Taps the barcode field | Home, idle; numeric keyboard opens (`inputmode="numeric"`) | Field label "Barcode (8 to 14 digits)" (placeholder) | Typing 13 digits one handed is tedious: large field, digit counter as visual help |
| B2 | Type the digits | Types `3017 6240 10701` | Home, typing; digit counter "13 digits" updates (not announced) | None | Spaces are accepted and stripped, people copy them from the pack |
| B3 | Look it up | Enter or "Look up" | Valid: navigate to `/product/3017624010701`. Invalid: inline error (B3x) | Valid: focus to product `h1`. Invalid: focus stays in field, error read through `aria-describedby` | Validate on submit only; once an error was shown, re-validate on each input and clear it as soon as the value is valid |
| B4 | See the result | Waits | Product loading, then loaded or not found (P2) | As A5, A6 | Not found must feel like an invitation, not an error |

### 3.3 Journey C: product page

Layout order on a phone (top to bottom), which is also the DOM and tab order:

1. **Product header:** front image (from OFF, CC BY-SA), `h1` product name, brand, quantity text.
2. **Scores block:** Green-Score badge with grade and "35/100", one sentence summary (from Sven's rules), estimate label if applicable, inline experimental note with link. Next to or below it: Nutri-Score badge with one line (from Nora's rules). Scores are never shown by colour only: letter, number and text are always present.
3. **Primary action:** "Add to basket" button. If the product is already in the basket it is replaced by a quantity stepper labelled "In your basket" (placeholder) and a "View basket" link.
4. **Best alternative teaser** (only when at least one better scored alternative exists): one line card "Greener option in this category: {name}, Green-Score B, +26 points" (placeholder) with a link that scrolls to the alternatives section. See nudge N1.
5. **Why this score** (`h2`): collapsed disclosure showing the first sentence; button "Show the details" (placeholder) expands the explanation parts: category baseline, ingredients and farming (labels), transport and origins, packaging, biodiversity (palm oil), total, CO2 fact (build plan 3.4). Each part has a status icon (positive, negative, unknown, neutral) **and** a text label for that status. Nutri-Score has its own short "Why" disclosure with the reason or the missing data message (from Nora's rules).
6. **Greener alternatives** (`h2`, `id="alternatives"`): 3 to 5 cards (states P8 to P11).
7. **Data source** (`h2`): link to the product on OFF, crowdsourced data note.

| Step | User goal | Action | Screen and state | Focus and announcement | Pain point and opportunity |
| --- | --- | --- | --- | --- | --- |
| C1 | Know if it is good for the planet | Reads scores block | Product loaded, score reveal plays once | Summary in live region | Grade, number, one sentence |
| C2 | Understand why | Taps "Show the details" | Explanation expands, parts appear in sequence | Focus stays on the button (`aria-expanded="true"`); the region is labelled "Why this score" | Long text overwhelms in a shop: parts are short, one line each, details per part only in text, no nested accordions |
| C3 | Compare | Scrolls to alternatives | Alternatives loaded | Live region "4 greener options found" (placeholder) when loaded, only if the section has been scrolled into view or focused | Show both scores on every card so a better Green-Score with a worse Nutri-Score is visible |
| C4 | Keep it | Taps "Add to basket" | Button morphs to a check, then to the stepper; basket badge bumps | Focus moves to the stepper group that replaces the button, so it stays in the same spot (see M3); live region "Added {name} to your basket" | Feedback within 100 ms, haptic tick where supported |

### 3.4 Journey D: swap to an alternative

Two entry points: (D1) an alternative card on a product page whose product is in the basket, (D2) the best swap hint in the basket.

| Step | User goal | Action | Screen and state | Focus and announcement | Pain point and opportunity |
| --- | --- | --- | --- | --- | --- |
| D1a | Replace the item in the basket | On the product page (product is in basket), taps "Swap in basket" on an alternative card | Card shows a short success state ("Swapped", check icon) | Focus stays on the card's button, which now reads "Swapped" and is disabled for 2 s, then becomes "View basket"; live region "Swapped {old} for {new}. Basket Green-Score now B, 61" (placeholder) | Swap keeps the quantity; one tap; undo in a toast |
| D1b | Change their mind | Taps "Undo" in toast | Basket restored exactly (position, quantity) | Live region "Swap undone" | No confirmation dialogs; undo is the safety net |
| D2a | Improve the basket most | In Basket, reads best swap hint, taps "Swap" | Swap animation in the list (M5), basket score animates to the new value (M6) | Focus moves to the new item's name link in the list; live region as D1a | The hint shows the result before the tap: "Basket goes from C 52 to B 61" (placeholder) |

Rules for every swap:
* The new item takes the **same position** and the **same number of units**.
* If the new product is already in the basket, units are added to the existing line and the old line is removed; toast says "Merged with the {name} already in your basket" (placeholder).
* The swap is a single basket write; undo restores the previous basket array exactly.
* Swap is only offered when the current product is in the basket. When it is not, alternative cards show "Add to basket" instead.

### 3.5 Journey E: basket

Layout order (phone): `h1` "Your basket", experimental note, **summary** (basket Green-Score, coverage, CO2 with comparison, best swap hint), then the **item list**. The summary is not sticky (a sticky panel would hide focused items and eat screen height on phones).

| Step | User goal | Action | Screen and state | Focus and announcement | Pain point and opportunity |
| --- | --- | --- | --- | --- | --- |
| E1 | See the total | Opens Basket | Basket loaded (from `localStorage`, renders instantly), background refresh if data is older than the cache time | Focus on `h1`; no announcement for the silent refresh unless a score changed | Works offline because the basket is local |
| E2 | Understand the total | Reads summary | Grade + score, "Based on 7 of 9 products" (placeholder), CO2 "About 12 kg CO2e, about as much as driving 63 km in a petrol car" (placeholder, factor 0.19 kg per km, build plan 3.6, Sven to confirm) | None | Coverage and flags make gaps visible; a link "How is this calculated?" goes to `/about#basket-method` |
| E3 | Adjust quantities | Taps + or − on an item | Units change, totals update | Live region "{name}: 3 units. Basket Green-Score C, 54" (debounced 600 ms after the last tap) | Stepper with large targets; typing a number is not needed |
| E4 | Remove an item | Taps "Remove" | Item collapses out, toast with Undo | Focus moves to the next item's name link, or to the previous one if it was the last, or to the empty state heading if the basket is now empty; live region "Removed {name}" | No "are you sure"; undo instead |
| E5 | Improve the basket | Uses best swap hint | See journey D2 | | |
| E6 | Come back next week | Returns to the site | Basket persists; disclaimer banner not shown again | | Basket teaser on Home shows item count and current grade |

---

## 4. States per view

Format per state: trigger, what the user sees, what they can do, focus and announcement, copy intent (placeholder). "Shell" means header, bottom bar and footer stay visible in every state.

### 4.1 Home (`/`)

| ID | State | Trigger | User sees | Next actions | Focus / announce | Copy intent |
| --- | --- | --- | --- | --- | --- | --- |
| H1 | Idle | Page load | Name search form (label, field, "Search" button), barcode form (label, numeric field, digit counter, "Look up" button), basket teaser if basket not empty, disclaimer banner on first visit | Search, look up, open basket | Default page focus | "Search by product name", "Or enter the barcode" |
| H2 | Typing | Input in either field | Field content; barcode digit counter updates ("13 digits") | Submit | Counter is `aria-live="off"`, read only via the field description on focus | none |
| S2 | Empty or too short query | Submit with fewer than 2 non space characters | Inline error under the name field; no request, no navigation | Fix and resubmit | Focus stays in field, `aria-invalid="true"`, error linked with `aria-describedby` | "Type at least 2 letters of a product name" |
| B3x | Invalid barcode | Submit fails validation (see M7) | Inline error under the barcode field with the reason and the digit count | Fix and resubmit, or use name search | As S2 | "Use digits only" / "You typed 6 digits. A barcode has 8 to 14." |
| H3 | Offline on load | `navigator.onLine === false` | Offline banner (G3); forms still usable; basket teaser still shown | Submitting tries the cache first; if not cached, G3 message under the form | Banner text in live region once | "You are offline. Saved products and your basket still work." |

### 4.2 Search results (`/search?q=`)

| ID | State | Trigger | User sees | Next actions | Focus / announce | Copy intent |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | Loading | Route entered, no cached result | Prefilled search form, `h1` "Results for {q}", 6 skeleton rows in the exact row layout (image square, two text lines, two small badge placeholders) | Edit query and resubmit (cancels the old request) | Focus on `h1`; if loading exceeds 1 s, live region "Searching"; after 8 s a line "Still searching, Open Food Facts is slow right now" | |
| R2 | Results | Response with ≥ 1 product | Up to 20 rows: image, name, brand, Green-Score mini badge (or "unknown"), Nutri-Score mini badge. Optional sort control "Relevance / Green-Score" (client side, no new request; unknown scores go last). Hint at the end: "Not here? Try a more specific name or enter the barcode." | Open a row, change sort, search again | Live region "{n} results" | |
| R3 | No results | Response with 0 products | Message, suggestions (check spelling, fewer words, use the barcode), link to Home barcode form | Edit query, go to barcode | Live region "No results for {q}" | "We found nothing for {q}." |
| R4 | Result without name | Row has no `product_name` | Row shows the brand and barcode instead, never an empty row | Open | | "Unnamed product ({code})" |
| R5 | Rate limited | G1 | G1 block in place of the list; cached results stay if present | Retry after countdown | See G1 | |
| R6 | Search unavailable | G2 (includes the OFF HTML "login required" 503, doc 06) | G2 block; suggestion to use the barcode instead (product reads are not affected) | Go to barcode form, retry later | See G2 | "Search is not available right now. You can still look up a barcode." |
| R7 | Offline | G3 | Cached results if this query was searched before (with "saved" note), otherwise G3 block | Retry when online | See G3 | |

### 4.3 Product (`/product/{code}`)

The product request and the alternatives request are separate. The page can be loaded while alternatives are still loading or failed.

| ID | State | Trigger | User sees | Next actions | Focus / announce | Copy intent |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | Loading | Route entered, not cached | Skeleton in the shape of the loaded page: image block, `h1` line, two badge circles with a text line each, button block. `h1` contains visually hidden text "Loading product {code}" | Back, use the bottom bar | Focus on `h1`; live region summary when loaded (see C1). 8 s: "Still loading" line. Timeout (Ada sets the value, proposal 15 s): G2 | |
| P1c | Loaded from cache | Product in client cache | Page renders immediately, no skeleton, score reveal still plays once per session | All | Same as loaded | |
| P2 | Not found (404) | API `product_not_found` (doc 02) | Friendly block, not styled as an error: product barcode shown, explanation that it is not in the Open Food Facts database yet, link to add it on Open Food Facts, buttons "Check the digits" (returns to Home with the barcode prefilled and focused) and "Search by name". If the code fails the GS1 check digit, an extra hint "The last digit does not match, maybe a typo?" Non food hint: "Is it a cosmetic product? Open Food Facts covers food only" (build plan edge case). | Edit barcode, search by name, add on OFF | Focus on `h1` "We could not find this product"; same text in live region | "We could not find this product. You can add it to Open Food Facts so everyone can see its score." |
| P3 | Invalid code in URL | Route code fails validation | Same block as B3x but as a page: "This does not look like a barcode" with a barcode form | Enter a barcode | Focus on `h1` | |
| P4 | Loaded, full scores | Grade present for both | Full layout (3.3) | Add, expand why, alternatives | Live region summary | |
| P5 | Estimated Green-Score | `missing_data_warning === 1` | Badge as usual plus a text tag "Estimate" next to the number (never by colour or icon only); first explanation line says which data was missing (from `environmental_score_data.missing`, wording from Sven) | Expand why; open on OFF to complete data | Included in summary: "Green-Score D, 35 out of 100, estimate" | "Some information is missing, so this score is an estimate." |
| P6 | No Green-Score | Grade is `unknown`, `not-applicable`, null or missing (doc 04: show a score only for a proper grade value) | Grey "unknown" badge, no number, reason from `states_tags` / `misc_tags` mapped by Sven's rules (doc 04 table). Why section replaced by "What is missing" with the reason and a link to complete the data on OFF. Add to basket stays available; basket will flag the item as "not counted". Alternatives section heading changes (see P10). | Add anyway, open on OFF, see scored products in the category | Summary: "Green-Score unknown, {short reason}" | "We could not compute a Green-Score: {reason}" |
| P7 | No Nutri-Score | `nutriscore_grade` is `unknown`, `not-applicable` or missing | Official "unknown" or "not applicable" Nutri-Score badge, reason from Nora's rules (doc 05 table). Not applicable is not presented as a problem. | As P4 | Summary includes "Nutri-Score unknown" or "Nutri-Score not applicable" | |
| P7b | Both unknown | P6 and P7 | Both badges unknown, one combined reason block, strong link to OFF | Open on OFF, search again | | |
| P8 | Alternatives loading | Product loaded and the alternatives section is within 200 px of the viewport (IntersectionObserver), or the user follows the teaser link | 3 skeleton cards in the card layout; teaser line (item 4 in 3.3) shows a skeleton line | Continue reading, add to basket | No announcement unless load takes more than 1 s and the section is in view | |
| P9 | Alternatives found | 1 to 5 results | Cards: image, name, brand, quantity, Green-Score badge with number, Nutri-Score badge, "what is better" line (for example "+26 points, organic and fair trade labels", from Sven's rules), actions "View" and either "Add to basket" or "Swap in basket". Order: Green-Score, then Nutri-Score (build plan 3.5). If fewer than 3 were found the list is simply shorter, with a note "Only {n} found in this category". | View, add, swap | Live region "{n} greener options" once, when in view | |
| P10 | Product has no score | P6 | Same list but heading "Products with a known Green-Score in this category" and no "+points" lines (there is nothing to compare with). Flag for Bram and Sven. | View, add | | |
| P11 | No alternatives | 0 results after all fallbacks (country filter dropped, parent category) | Short honest message. If the product already has the best score found: "This is among the best scored products we found in this category" (claim to be checked by Sven). Otherwise: "We found no products with a better Green-Score in this category." Link "Search by name" | Search | Live region once, when in view | |
| P12 | Alternatives failed | Rate limited, unavailable or offline on the alternatives request only | Compact inline version of G1, G2 or G3 inside the section; the rest of the page stays fully usable | Retry (button) | | "We could not load alternatives right now." |
| P13 | Product without image | No `image_front_small_url` | Neutral placeholder shape with no alt text (decorative); name carries the meaning | | | |
| P14 | Product without name | No `product_name` | `h1` "Unnamed product", barcode below | | | |

### 4.4 Basket (`/basket`)

| ID | State | Trigger | User sees | Next actions | Focus / announce | Copy intent |
| --- | --- | --- | --- | --- | --- | --- |
| K1 | Empty | 0 items | Calm empty state: short line on what the basket does, primary button "Find a product" (to `/`, focuses the name field). No summary, no experimental note. | Find a product | Focus on `h1` | "Your basket is empty. Add products to see their total Green-Score." |
| K2 | Loaded | ≥ 1 item | Summary + item list. Each item: image, name link (to product page), quantity text ("400 g"), Green-Score mini badge, units stepper (min 1, max 99), "Remove" button, flags (K4, K5) | Change units, remove, swap, open product | Focus on `h1` | |
| K3 | Refreshing | Basket data older than the product cache time and online | Everything stays visible with the last known values; a small text "Updating scores" next to the summary heading. One batch request (build plan 3.6). | All actions stay enabled | No announcement unless a grade changed: "Scores updated. Basket Green-Score now C, 52" | |
| K4 | Item without score | Item has no Green-Score | Item shows "unknown" badge and a text flag "Not counted in the basket score"; it still counts in "Y" of the coverage line | Open product to see why, remove | | "No Green-Score, not counted" |
| K5 | Item without weight | Item has no `product_quantity` | Text flag "Weight estimated (500 g per unit)" (default from Sven's spec, build plan says 500 g) with an info link to `/about#basket-method` | | | |
| K6 | No scored items | ≥ 1 item, none with a score | Summary shows "No basket score yet" with the reason ("None of these products has a Green-Score"), coverage "Based on 0 of {n} products"; CO2 shown only if any item has CO2 data | Find alternatives from item pages | | |
| K7 | Partial coverage | Some items without score | Coverage line always shown: "Based on {x} of {y} products"; when x < y the line links to the first unscored item | | | |
| K8 | CO2 partial or missing | Some or all items lack Agribalyse CO2 | If none: CO2 row reads "CO2 estimate not available for these products". If some: "About {kg} kg CO2e, based on {x} of {y} products" | | | |
| K9 | Best swap available | At least one item has a cached alternative that raises the basket score | Hint card: "Biggest improvement: swap {old} for {new}. Basket goes from C 52 to B 61" (placeholder) with "Swap" and "View {new}" | Swap, view, ignore | | Gain framing, no guilt |
| K10 | Best swap unknown | Alternatives not yet fetched for any item | Button "Find the best swap" (placeholder). On tap: fetches alternatives for the items with a score, one category at a time through the throttle, shows progress "Checking 2 of 4 products", then K9 or K11 | Tap, ignore | Live region at the end with the result | Proposal to save the search budget; Ada to confirm |
| K11 | No better swap | No alternative improves the basket | Line "No better swap found for these products" | | | |
| K12 | Offline | G3 | Basket fully usable from local data; banner "Showing saved scores"; best swap search disabled with the reason | Edit basket | | |
| K13 | Storage unavailable | `localStorage` throws (private mode, full) | Basket works for this session in memory; note "Your basket will not be saved on this device" | | Live region once | |
| K14 | Basket limit | 50 distinct products (proposal) | "Add" buttons elsewhere show a message instead of adding: "Your basket is full (50 products)" | Remove items | Live region | Priya to confirm the limit |

### 4.5 About (`/about`) and Page not found

| ID | State | User sees | Focus |
| --- | --- | --- | --- |
| A1 | Default | Sections with `h2` and the anchors from 2.1; the grade table A+ to F with impact words (doc 04) | `h1`; when entered with an anchor, focus the target `h2` (`tabindex="-1"`) |
| NF1 | Unknown route | "Page not found", links to Home and Basket | `h1` |

### 4.6 Global states (any view that makes a request)

The UX needs one error kind per case from the proxy. Proposed kinds for Ada: `not_found`, `invalid_code`, `rate_limited` (with optional `retryAfterSeconds`), `upstream_unavailable` (5xx, timeouts, non JSON answers such as the OFF HTML 503 page), `offline` (network failure while `navigator.onLine` is false), `unknown`.

| ID | State | User sees | Next actions | Rules |
| --- | --- | --- | --- | --- |
| G1 | Rate limited | Calm block: "Lots of requests right now. You can try again in {s} seconds" (placeholder) with a visible countdown when `retryAfterSeconds` is known, otherwise "in about a minute". Cached content stays on screen. | "Try again" button, enabled when the countdown ends | No automatic retry loop from the client. The countdown text updates every second visually but is not announced each second (only the start and "You can try again now"). No urgency styling. |
| G2 | Upstream unavailable | "Open Food Facts is not responding right now" (placeholder); cached content stays visible with "Saved {time ago}" | "Try again" (one manual retry per tap); on search: "Look up a barcode instead" | Never show raw errors or status codes to the user. |
| G3 | Offline | Banner under the header: "You are offline. Saved products and your basket still work." Requests for uncached data show an inline message where the content would be. | Retry happens automatically once when the `online` event fires (one request, not a loop), plus a manual "Try again" | Banner disappears with a live region message "Back online" |
| G4 | Unknown error | "Something went wrong" with "Try again" and "Go to Home" | | Logged for developers (no personal data) |
| G5 | Slow response | After 8 s of loading: a line "Still loading, Open Food Facts is slow right now"; skeleton stays | Cancel by navigating away | |

---

## 5. Motion foundations

### 5.1 Setup

* Package `motion`, imports from `motion/react`.
* Wrap the app in `<MotionConfig reducedMotion="user">`. With reduced motion this turns off transform and layout animations; opacity animations remain, so each spec below also states the reduced variant explicitly, and components use `useReducedMotion()` where the variant differs (count up, stagger).
* Animate only `transform` and `opacity`. Height changes use `layout` or a CSS grid row trick, never animated `height` or `backdrop-filter`.
* Never block input during an animation. A second tap during an animation acts on the final state.

### 5.2 Timing tokens (final values for the PoC)

| Token | Value | Use |
| --- | --- | --- |
| `press` | 120 ms, ease `[0.2, 0, 0, 1]` | Press and hover feedback, `whileTap={{ scale: 0.97 }}` |
| `quick` | 200 ms, ease out `[0.2, 0, 0, 1]` | Small state changes: error text in, badge bump, button label morph |
| `exit` | 150 ms, ease in `[0.4, 0, 1, 1]` | Anything leaving: toast out, removed item fade |
| `standard` | spring `{ type: "spring", stiffness: 300, damping: 30 }` (settles in about 300 ms, no visible overshoot) | List items entering, layout shifts, swap, stepper value |
| `reveal` | 500 ms, ease `[0.16, 1, 0.3, 1]` | Score number count up, basket score change |
| `route` | 180 ms enter (opacity 0 to 1, y 8 to 0), 120 ms exit (opacity only) | View transitions |
| `stagger` | 40 ms per item, capped at 6 items (later items appear with the 6th) | Explanation parts, alternatives, result rows |
| `reduced` | 0 ms, or opacity fade of at most 120 ms | Reduced motion fallback for everything above |

---

## 6. Micro interactions

Each uses the Saffer model (trigger, rules, feedback, loops and modes).

### M1 Score reveal (product view)

* **Trigger:** product data rendered (from network or cache).
* **Rules:** plays once per product per session (remember codes in `sessionStorage`); later visits show the final state instantly. Plays only when the scores block is in the viewport. Does not play for unknown scores (the unknown badge just fades in with `quick`).
* **Feedback:** Green-Score badge fades in and scales from 0.96 to 1 (`quick`). The number counts up from 0 to the final value over `reveal` (500 ms) with ease out, integers only; the grade letter is visible from the start (the letter is the key information, the count up is decoration). Nutri-Score badge fades in 80 ms later (`quick`). The one sentence summary fades in after the number lands (opacity only, `quick`).
* **Loops and modes:** none. No sound.
* **Reduced motion:** final values shown instantly, no scale, no count up.
* **Accessibility:** the animated number is `aria-hidden="true"`; a visually hidden sibling holds the final text ("Green-Score D, 35 out of 100"), so screen readers never hear intermediate values. The summary goes to the live region as in C1.
* **Component:** custom with Motion `animate()` on a motion value (no extra dependency). Optional: React Bits **Count Up** (`CountUp`, https://reactbits.dev/text-animations/count-up), replaces the custom counter. Use only if it needs nothing heavier than `motion` and it accepts a reduced motion switch; check before install (the site was not reachable from this session, see report).

### M2 Explanation parts appear (why this score)

* **Trigger:** user taps "Show the details" (`aria-expanded` toggles).
* **Rules:** the panel opens with a layout animation; the 5 to 7 parts appear one by one. Collapsing hides all parts at once. The open or closed choice is remembered for the session, so the next product opens the same way.
* **Feedback:** each part: opacity 0 to 1 and y 6 to 0, `standard` spring, `stagger` 40 ms. Total under 400 ms. Chevron rotates 180 degrees (`quick`).
* **Reduced motion:** panel opens instantly, all parts visible at once, chevron swaps without rotation.
* **Accessibility:** button with `aria-expanded` and `aria-controls`; content is in the DOM order after the button; parts are a list (`ul`), each status icon has a text equivalent ("Bonus", "Penalty", "Unknown", "No effect", placeholder).
* **Component:** custom (Motion + native button). Optional: React Bits **Animated Content** (`AnimatedContent`) for the part entrance; not needed.

### M3 Add to basket

* **Trigger:** tap or Enter or Space on "Add to basket" (product view, alternative card, or search result if added later).
* **Rules:** adds 1 unit, writes to `localStorage` immediately (optimistic, no network). If the product is already in the basket the button is not shown (the stepper is). If the basket is full, see K14. Double taps never add twice: while the button shows "Added" it is `aria-disabled="true"` and ignores taps, and afterwards it is replaced by the stepper.
* **Feedback:** within 100 ms: press scale 0.97 (`press`). Label morphs from "Add to basket" to a check icon with "Added" (`quick`, cross fade). After 900 ms the button area turns into the quantity stepper "In your basket: 1" (layout animation, `standard`). Basket badge in header or bottom bar bumps: scale 1 to 1.15 to 1 over 250 ms, and the number changes. Haptic: `navigator.vibrate(10)` where supported, only as an extra.
* **Loops and modes:** a toast is not used here (the inline morph is enough); one toast would be noise in a shop.
* **Reduced motion:** label changes instantly to "Added", stepper replaces it after 900 ms without layout animation, badge number changes without bump. Haptic stays (it is not motion), but is skipped when the device has no support.
* **Focus:** the button is replaced, so focus must not be lost: focus moves to the stepper group (`role="group"`, `aria-label="Quantity of {name} in your basket"`, `tabindex="-1"`), from where Tab reaches "Decrease", the value and "Increase".
* **Accessibility:** live region "Added {name} to your basket. {n} products in basket." (placeholder).
* **Component:** custom. Optional: none needed; avoid confetti and Click Spark here (too loud for a grocery app).

### M4 Quantity change (stepper)

* **Trigger:** tap on "Decrease" or "Increase" (product view stepper or basket item); keyboard Enter or Space on those buttons.
* **Rules:** integer units, min 1, max 99. At 1, "Decrease" is disabled (`aria-disabled="true"`, still focusable so the reason can be read: "Use Remove to take it out", placeholder). Removal is a separate button, never a side effect of decreasing. Each tap updates the basket immediately; totals recompute immediately.
* **Feedback:** the number slides up (increase) or down (decrease) by 6 px with a cross fade (`standard`); basket totals update with M6.
* **Loops:** rapid taps are all applied; the announcement is debounced (600 ms after the last tap).
* **Reduced motion:** number changes instantly.
* **Accessibility:** buttons named "Increase quantity of {name}" and "Decrease quantity of {name}"; value in an element with `aria-live="off"`; the debounced message goes to the global live region ("{name}: 3 units").
* **Component:** custom (native buttons). Optional: React Bits **Counter** (`Counter`) for an odometer style digit; not recommended for the PoC (one digit change does not need it).

### M5 Swap

* **Trigger:** "Swap in basket" on an alternative card (product view) or "Swap" in the best swap hint (basket).
* **Rules:** see 3.4. Single write, undo available for the toast duration.
* **Feedback in the basket list:** old row fades out and moves 12 px left (`exit`), new row fades in from 12 px right at the same position (`standard`), surrounding rows hold still (`AnimatePresence mode="popLayout"` with `layout` on rows). The new row gets a soft highlight for 1.2 s (Iris defines the visual), then fades back. The summary score animates (M6). Toast: "Swapped {old} for {new}" with "Undo" and "View basket" (on product view only).
* **Feedback on the product view card:** button label morphs to check plus "Swapped" (`quick`); the "Add to basket" stepper area above returns to "Add to basket" because the current product is no longer in the basket.
* **Reduced motion:** rows replace instantly, highlight shown as a static outline for 1.2 s without fading animation, score changes instantly.
* **Accessibility:** live region "Swapped {old} for {new}. Basket Green-Score now {grade}, {score}." Focus: see D1a and D2a.
* **Component:** custom Motion. Optional: none.

### M6 Basket score change

* **Trigger:** any basket change (add, remove, units, swap, refresh) that changes the score, grade, coverage or CO2.
* **Rules:** the number animates from the old to the new value; the grade letter changes at the moment the number crosses the threshold. If the grade improves, the badge gets one gentle pulse (scale 1 to 1.06 to 1 over 400 ms). If the score goes down, the number simply animates down: no shake, no red flash, no sound (symmetric and calm; see nudge N3).
* **Feedback:** number `reveal` (500 ms). CO2 number animates the same way. Coverage text changes instantly.
* **Reduced motion:** values change instantly; no pulse.
* **Accessibility:** for add, remove and swap the change is included in that action's message; for unit changes it is included in the debounced message; for refresh, see K3.
* **Component:** same counter as M1.

### M7 Barcode input validation

* **Trigger:** submit of the barcode form (Enter or "Look up").
* **Rules:**
  1. Strip spaces (and only spaces).
  2. If any non digit remains: error "Use digits only".
  3. If fewer than 8 or more than 14 digits: error with count "You typed {n} digits. A barcode has 8 to 14."
  4. Else navigate to `/product/{code}`.
  5. No GS1 check digit check before the lookup (the scanning tutorial warns that some producers use made up codes); the check digit hint appears only on the not found state (P2).
  6. After a failed submit the field re-validates on every input and clears the error as soon as the value is valid (reward early, punish late).
  7. The field uses `inputmode="numeric"`, `autocomplete="off"`, `enterkeyhint="search"`, no `maxlength` (people paste with spaces), no native `pattern` validation bubbles.
* **Feedback:** the visual digit counter below the field ("13 digits") updates while typing. Error text appears below the field (`quick`, opacity and y 4 to 0); no shake animation. The field gets the error style from Iris.
* **Reduced motion:** error appears instantly.
* **Accessibility:** `aria-invalid="true"`, error id in `aria-describedby` together with the hint id; focus stays in the field (or returns to it if submit came from the button). Error text explains the fix (WCAG 3.3.1, 3.3.3).
* **Component:** native input. Optional: none.

### M8 Search submit

* **Trigger:** Enter in the name field or "Search" button.
* **Rules:** trim; fewer than 2 characters: S2 error. Same query as the current results: no new request, focus moves to the results `h1`. While a search is loading, a new submit with a different query cancels the old one (AbortController). No request while typing, ever.
* **Feedback:** press feedback (`press`); navigation with `route` transition; skeleton rows appear at once; rows enter with `stagger` when results arrive (first 6 staggered, the rest appear with the 6th).
* **Reduced motion:** rows appear at once, route without movement.
* **Accessibility:** form has `role="search"`; field has a visible label; results `h1` gets focus; result count goes to the live region.
* **Component:** native form. Optional 21st.dev search input: not recommended, a native input is lighter and fully accessible.

### M9 Remove with undo

* **Trigger:** "Remove" on a basket item.
* **Rules:** removes at once; the toast keeps an undo for 8 s (paused on hover or focus). Undo restores the item at its old position with its old units.
* **Feedback:** row fades out and the list closes the gap with `layout` (`exit` then `standard`). Toast in from below (opacity and y 8 to 0, `quick`), out with `exit`.
* **Reduced motion:** row disappears instantly, toast appears and disappears with a 120 ms fade.
* **Accessibility:** focus as in E4; live region "Removed {name}. Undo is available." When undo is used, focus returns to the restored item's name link.
* **Component:** custom toast, or shadcn/ui **Sonner** if the architect already uses shadcn (check that it does not take focus and that its live region does not double the global one).

### M10 Loading skeleton to content

* **Trigger:** request start and end.
* **Rules:** skeletons match the final layout so nothing jumps (CLS near 0). If a response arrives in under 150 ms the skeleton is not shown at all (avoids a flash). A subtle shimmer is allowed, slow (1.5 s per cycle) and only while loading.
* **Feedback:** content cross fades over the skeleton (`quick`).
* **Reduced motion:** no shimmer (static grey blocks), content appears instantly.
* **Accessibility:** the skeleton container has `aria-busy="true"`; skeleton blocks are `aria-hidden`.

### M11 Press states and route transitions

* **Press:** all buttons and tappable cards `whileTap={{ scale: 0.97 }}` (`press`). Cards with a link inside use the stretched link pattern; only one tab stop per card for "open", plus separate buttons for actions.
* **Route:** enter `route` token; exit opacity only. `AnimatePresence mode="wait"` is not used (it delays the next view); the old view simply leaves while the new one enters.
* **Reduced motion:** no scale on press (a colour or outline change from Iris instead), no route animation.

### M12 First visit disclaimer banner

* **Trigger:** first page load without `gc.disclaimerSeen`.
* **Feedback:** present at load (no slide in), so it does not push content after the user starts reading. "Got it" collapses it with `layout` (`exit`).
* **Reduced motion:** disappears instantly.
* **Focus:** after "Got it", focus moves to the `h1` of the current view.

---

## 7. Keyboard and focus flow

General rules:
* On every route change, focus moves to the new view's `h1` (`tabindex="-1"`, no visible focus ring on programmatic focus of headings, visible ring on all interactive elements). The document title updates at the same time.
* Exception: on back navigation to search results, focus returns to the row link that was opened, and scroll position is restored.
* Visible focus everywhere, never hidden under the header or bottom bar (`scroll-margin` on focusable elements equal to the header or bar height).
* All actions are native `button` or `a` elements. No custom key handlers except `Escape` on the toast.
* Tab order follows the visual order in 3.3 and 3.5.

| Journey | Keyboard path |
| --- | --- |
| A Search | Skip link → name field (type, Enter) → results `h1` gets focus → Tab: search field, Search button, sort control, then result row links in order → Enter opens product → product `h1` gets focus → browser back → focus on the row link that was opened |
| B Barcode | Tab to barcode field (or Skip link then Tab past the name form) → type, Enter → valid: product `h1`; invalid: focus stays in field and the error is read |
| C Product | `h1` → Tab: "Back to results" (if present) → Green-Score "About the scores" link → "Add to basket" → best alternative teaser link (moves focus to the alternatives `h2`) → "Show the details" (Enter or Space toggles) → explanation content is text, not focusable, except "Open on Open Food Facts" links → alternatives: per card the "View" link, then "Add to basket" or "Swap in basket" → data source link → footer links |
| C Add | Enter on "Add to basket" → focus moves to the stepper group → Tab to "Decrease" (disabled, readable), value, "Increase" |
| D Swap (product) | Enter on "Swap in basket" → focus stays on the same button (now "Swapped", then "View basket") → the toast never steals focus; it sits in the DOM right after `main` and before the footer, so Tab reaches "Undo" before the footer links |
| D Swap (basket) | Enter on "Swap" in the hint → focus moves to the new item's name link in the list |
| E Basket | `h1` → "About the scores" link → summary: "How is this calculated?" link, best swap "Swap" and "View" → each item: name link, Decrease, Increase, Remove → footer. After Remove: focus to the next item's name link (or previous, or the empty state `h1`) |
| Toast | Tab reaches "Undo" and "View basket"; `Escape` closes it and returns focus to where it was before entering the toast |
| Disclaimer banner | Reached first inside `main`; "Got it" moves focus to the view `h1` |

---

## 8. Ethical nudges (reviewed by Lucas with the designing-ethical-nudges skill; Bram must review)

| Nudge | Framework | Where | Design | Ethics check | Measure |
| --- | --- | --- | --- | --- | --- |
| N1 Best alternative teaser | EAST Salient / Easy | Product view, under the scores and the add button | One line with name, grade and gain in points; link scrolls to alternatives | Transparent (shows the numbers and why), easy to ignore (one line, no modal), user can still add the original product with equal prominence (the add button comes first) | Usability task 3: find a greener option |
| N2 Gain framing on alternatives | MINDSPACE Affect / Attractive | Alternative cards | "+26 points, organic label" instead of "your product is 26 points worse" | No shaming, both scores visible, Nutri-Score shown even when worse for the alternative | Task 3 success, confidence rating |
| N3 Timely basket feedback | EAST Timely | Basket summary | Score animates on change; gentle pulse only when the grade improves; a drop is shown calmly, without negative motion | Symmetric honesty: decreases are always shown; no red alarm. The positive pulse is a mild reward; Bram to confirm it is not manipulative | Task 4 |
| N4 Best swap hint | EAST Easy | Basket | Shows the effect before the tap ("C 52 to B 61"), one tap swap with undo | Not default, not pre selected, ignorable, explains itself | Task 4 |
| N5 Sort by Green-Score | Salience | Search results | User chosen sort control; default is relevance so the user finds what they looked for | No hidden reordering; the user controls it | Observation |

Avoided on purpose: confirmshaming ("No thanks, I like pollution"), confirmation dialogs before adding a low score product, warnings on removing a high score product, fake urgency (the rate limit countdown is factual and neutral), social proof claims ("most shoppers choose ...", we have no data), automatic swaps, red flashes or shake animations for bad grades, confetti or streaks.

Items for Bram: N3 pulse asymmetry, P10 heading for unscored products, P11 "among the best" claim (also Sven), whether N1 belongs above or below the add button.

---

## 9. Optional third party components (light only)

| Need | Default (no dependency) | Optional component | Replaces | Notes |
| --- | --- | --- | --- | --- |
| Score count up | Motion `animate()` on a motion value | React Bits Count Up (`CountUp`), `npx shadcn@latest add https://reactbits.dev/r/CountUp-TS-TW` | M1 and M6 custom counter | Verify dependencies (only `motion` acceptable) and reduced motion handling |
| Explanation part entrance | Motion `stagger` | React Bits Animated Content (`AnimatedContent`) | M2 entrance | Only if it uses `motion` and not `gsap` |
| Toast with undo | Custom | shadcn/ui Sonner | M9 toast | Check focus behaviour and live region |

Not to be used on core screens: anything based on three or ogl, cursor effects, Click Spark, confetti, Glitch or Falling Text, animated backgrounds behind the scores. No 21st.dev component is required for this draft; picking from 21st.dev costs code retrievals (2 per day on the free plan) and adds vetting work, so it is better left for Iris's visual pass. Every component that is added goes into `docs/specs/third-party-components.md`.

---

## 10. Acceptance checklist for engineers (UX part)

- [ ] Every state ID in section 4 is reachable and has a test (MSW fixtures from `docs/samples/` for loaded, estimate, unknown, not found; mocked errors for G1 to G3).
- [ ] No request is made while typing in either field.
- [ ] Focus lands on the `h1` after every route change; back to results restores the focused row.
- [ ] Every status message in section 6 is announced through the global live region.
- [ ] With `prefers-reduced-motion: reduce` there is no transform, no count up, no stagger, no shimmer.
- [ ] Scores always show letter, number (when known) and text; unknown and estimate are text, not colour only.
- [ ] Experimental note visible on Product and Basket; attribution footer on every view; product source link on Product.
- [ ] Basket works offline and after reload; undo restores position and units.
- [ ] Targets at least 44 by 44 px for steppers, Remove, Add, Swap, bottom bar items.

---

## 11. Open points to align with parallel specs

| With | Point |
| --- | --- |
| Ada (architecture) | Error kinds in 4.6; `retryAfterSeconds` in rate limit responses; request timeout (proposal 15 s); whether basket items store a snapshot (name, image, score, quantity) for instant and offline rendering; lazy alternatives loading (P8) and on demand best swap (K10) to save the search budget; client cache in `sessionStorage` or memory. |
| Felix (OFF data) | The exact Open Food Facts URL for "add this product" (docs 01 to 08 only document the product page URL `https://world.openfoodfacts.org/product/{code}` and write APIs, not a web contribution page). Until confirmed, P2 links to the product page URL for that code, or to https://world.openfoodfacts.org. |
| Sven (green score rules) | One sentence summary per grade, explanation part wording and status per part, unknown reasons, "what is better" line, P11 claim, CO2 comparison factor and wording, default weight 500 g. |
| Nora (nutrition rules) | Nutri-Score one line and missing reasons; whether alternatives with a worse Nutri-Score need a visible note; allergen block and its disclaimer if it is in scope. |
| Priya (backlog) | Which states are Must for the first build; basket limit (K14); whether search result rows get a quick add button (not in this draft). |
| Iris (visual spec) | Badge visuals, error and highlight styles, skeleton look, bottom bar visual, reduced transparency variants. Behaviour here, look there. |
| Wren (copy) | All placeholder strings; tone for not found, unknown and rate limit states. |
| Aria (accessibility) | Review of the live region strategy, focus rules and the stepper pattern. |
