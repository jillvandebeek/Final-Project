---
name: writing-ux-copy
description: "Writes GreenCart's user facing text in plain language: score explanation templates built from the domain rules, microcopy, buttons, empty and error states, onboarding, disclaimers and attribution, in one translation ready copy file, with a friendly, honest tone and no dashes in prose. Use for any text a user will read."
---
# Writing UX copy

## Voice

Friendly, honest, short. Explains, never lectures or shames. Says "estimate" when it is one. Reading level about B1.

## House rules

* No hyphen or double hyphen used as a dash in sentences; use commas, colons or full stops.
* Numbers with units: "61/100", "about 3.6 kg CO2e".
* Sentence case for buttons and titles; buttons are verbs ("Find greener options").
* Every environmental sentence comes from the sustainability rules; every health sentence from the nutrition rules.
* Never "eco friendly", "green product", "healthy" as absolute claims.

## Copy file

`src/content/copy.en.json`, flat keys by screen, ICU style placeholders, ready for `nl` and `fr` later:

```json
{
  "product.green.baseline": "Products in this category ({category}) usually have a {level} impact on the planet.",
  "product.green.labels.bonus": "Bonus for certified labels ({labels}): +{points}.",
  "product.green.origins.unknown": "We do not know where the ingredients come from, so a small penalty applies ({points}).",
  "product.green.estimate": "Some information is missing, so this score is an estimate.",
  "state.notFound.title": "We could not find this product",
  "state.rateLimited.body": "Lots of searches right now. Try again in {seconds} seconds."
}
```

## Required texts

Attribution footer, Green-Score experimental outside France, data may be incomplete, allergen warning, basket method on the About page, privacy note (basket stays on your device).

Output: the copy file plus `docs/specs/ux-copy.md` (tone guide and the template rules per explanation part).

---
Used by: Lucas (ux-cx-designer), Wren (ux-writer), Tess (tech-writer).
