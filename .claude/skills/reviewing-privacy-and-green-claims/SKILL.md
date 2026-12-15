---
name: reviewing-privacy-and-green-claims
description: "Reviews GreenCart features and wording for GDPR (data minimisation, localStorage basket, no tracking without consent), EU green claims rules (no vague claims like eco friendly, substantiated and specific statements), and correct trademark use of Green-Score and Nutri-Score. Use for privacy notices, any environmental or health claim, badges, marketing text, and before public deploys."
---
# Reviewing privacy and green claims

## Privacy (GDPR)

* The PoC has no accounts. The basket lives in `localStorage` on the device: say so in a short privacy note.
* No analytics or third party trackers without consent. Netlify function logs must not store more than needed (no full IPs in our own logs).
* Never put personal data in requests to Open Food Facts; the User-Agent holds an app name and a project contact, not a person's private email unless the user approves.

## Green claims

Rules in the spirit of the EU rules against greenwashing (Empowering Consumers Directive): claims must be specific, substantiated and not overstated.

| Avoid | Prefer |
| --- | --- |
| "eco friendly", "green product", "climate neutral" | "Green-Score B (61/100) according to Open Food Facts" |
| "the sustainable choice" | "scores 26 points higher on the Green-Score" |
| a CO2 number without unit or source | "about 3.6 kg CO2e for this 400 g jar (Agribalyse estimate)" |

Every environmental claim must trace to a field in `environmental_score_data` and be approved by sustainability-analyst. Every health claim needs nutrition-expert approval and no health promises.

## Trademarks

Use "Green-Score" and "Nutri-Score" as names of the scores, with the official badges from `static.openfoodfacts.org` (doc 04 and doc 05). Do not alter the badges or imply endorsement by Open Food Facts or the Nutri-Score owners.

Output: findings in `docs/specs/legal-and-privacy.md` with severity (blocker, should fix, note).

---
Used by: Leonie (legal-privacy-advisor), Sven (sustainability-analyst), Bram (behavioral-economist), Wren (ux-writer).
