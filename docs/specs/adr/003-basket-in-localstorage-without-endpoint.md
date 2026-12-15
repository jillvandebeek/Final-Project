# 003 Basket in localStorage, scored from snapshots, no server endpoint

Status: accepted (15 December 2026, Ada)

Context: The basket needs per item Green-Score, quantity in grams and CO2 per kg. The doc 07 batch refresh (`/api/v2/search?code=a,b,c`) returns v2 names and docs 01 to 08 do not confirm that dotted fields such as `ecoscore_data.agribalyse.co2_total` work on v2; asking for the full `ecoscore_data` is large (about 65 country keys per map). Accounts are out of scope.

Decision:
* The basket is stored in `localStorage` under `greencart.basket.v1` as `StoredBasket` (`shared/model.ts`): `{ version: 1, items: [{ code, units, snapshotAt, snapshot }] }`.
* Items are added from a full `Product` (product page). Adding from a list or an alternative card first loads `GET /api/product/:code` (usually cached). The snapshot copies name, brand, image, grams, the displayed Green-Score (grade, score, basis, estimated), Nutri-Score grade, `co2PerKg`, and the top alternative when the alternatives list was already loaded.
* The basket view never triggers alternative searches. Best swap (green-score-rules 4.6, backlog GC-14) uses the `topAlternative` stored in each snapshot; items without one are skipped, as the rules allow.
* `shared/domain/basket.ts` `scoreBasket()` scores the snapshots in the browser. Formulas come from `docs/specs/green-score-rules.md`.
* No `/api/basket` route in the first draft. Reading is defensive: invalid JSON or an unknown version gives an empty basket, never a crash.

Consequences: zero OFF calls for the basket, works offline, simple. Snapshots can go stale; `snapshotAt` lets the UI show the date. A refresh endpoint can be added later as `GET /api/basket?codes=a,b,c` (max 30 codes) once the v2 field question is tested.

Alternatives considered: `POST /api/basket/refresh` now (extra endpoint and an unverified field path for CO2); one product read per item on every visit (burns the 15 per minute budget quickly).
