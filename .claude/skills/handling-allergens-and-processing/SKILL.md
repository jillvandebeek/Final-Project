---
name: handling-allergens-and-processing
description: "Handles allergen, NOVA processing group and ingredient analysis data (palm oil, vegan, vegetarian) in GreenCart safely: field names, wording, disclaimers and the rule that allergen data is crowdsourced and never a medical guarantee. Use whenever allergens, NOVA, palm oil or diet labels appear in specs, UI or copy."
---
# Handling allergens and processing

## Fields (doc 05)

* `allergens_tags`: for example `en:milk`, `en:nuts`, `en:soybeans`.
* `nova_group`: 1 (unprocessed) to 4 (ultra processed); may be missing.
* `ingredients_analysis_tags`: `en:palm-oil`, `en:palm-oil-free`, `en:may-contain-palm-oil`, `en:palm-oil-content-unknown`, `en:vegan`, `en:vegetarian` and their negatives or unknowns.
* Product attributes (`attribute_groups`) give a `match` 0 to 100 per attribute, for example `allergens_no_nuts`.

## Rules

1. Allergen info always comes with: "Data from Open Food Facts may be incomplete. Always check the package." It is never a guarantee.
2. Missing allergen data is shown as "unknown", never as "none".
3. NOVA: show the group number with its plain meaning; missing means unknown.
4. Palm oil links to the Green-Score threatened species malus (-10) only when `adjustments.threatened_species` says so; do not double count.
5. Display tag names readably: strip the `en:` prefix and turn hyphens into spaces in the UI layer.
6. PoC scope: preferences such as vegan or nut free are an extra; if built, the OFF ranking rule is in doc 05 (mandatory: match × 4 and exclude when match < 20).

---
Used by: Leonie (legal-privacy-advisor), Nora (nutrition-expert), Wren (ux-writer).
