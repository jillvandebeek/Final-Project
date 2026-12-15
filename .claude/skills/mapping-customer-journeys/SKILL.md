---
name: mapping-customer-journeys
description: "Maps GreenCart customer journeys (scan or search, understand the score, choose an alternative, build and improve a basket) with steps, user goals, emotions, pain points and opportunities, and lists every screen state. Use at the start of UX work, when a new flow is added, or when checking that no state is forgotten."
---
# Mapping customer journeys

## Personas for the PoC (proposal)

* The curious shopper: wants to know quickly whether a product is good for the planet.
* The swapper: already cares, wants a better option in the same category.
* The planner: builds a weekly basket and wants to improve its total.

## Journey table format

| Step | User goal | Action | Screen and state | Emotion | Pain point | Opportunity |
| --- | --- | --- | --- | --- | --- | --- |

Core journeys: (1) barcode to score to explanation, (2) product to alternative to swap, (3) basket build to total to best swap, (4) name search to result to product.

## States every screen must cover

Idle, typing (no search yet), loading, success, empty result, not found, product without Green-Score, score is an estimate, rate limited or search unavailable, offline (cached data), error. Each state has: what the user sees, what they can do next, copy intent.

## Moments that matter

* First result: the score and one sentence why, within one screen.
* Unknown score: honest reason and a next step (try an alternative, open on Open Food Facts).
* Swap: visible improvement in the basket.

Output: `docs/specs/ux-journeys.md`.

---
Used by: Priya (product-strategist), Bram (behavioral-economist), Lucas (ux-cx-designer).
