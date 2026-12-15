---
name: checking-open-data-licenses
description: "Checks GreenCart against the Open Food Facts licenses (ODbL for the database, DbCL for contents, CC BY-SA for images), the required attribution and disclaimers, and the licenses of copied code from 21st.dev and React Bits. Use for attribution text, footers, caches of OFF data, image use, or before any public deploy."
---
# Checking open data licenses

Source: `docs/06-rate-limits-polite-use-and-license.md`.

## Open Food Facts

| Part | License | Obligation |
| --- | --- | --- |
| Database | ODbL 1.0 | Attribute; a derived database (for example a cache or "best in category" table) is shared under ODbL; do not mix with other product databases |
| Product facts | DbCL 1.0 | Attribute |
| Images | CC BY-SA 3.0 | Attribute; may contain third party trademarks; never use as our branding |

Required on screen:

1. Attribution with a link to https://world.openfoodfacts.org, and to `https://world.openfoodfacts.org/product/{code}` on product views.
2. Data may be incomplete or wrong; not for medical use (near allergens).
3. Green-Score experimental outside France (Belgium needs it at least once).
4. "Estimate" when the score was computed with missing data.

Example footer: "Product data from Open Food Facts (openfoodfacts.org), available under the Open Database License. Images CC BY-SA."

## Copied UI code

* React Bits: free and open source per reactbits.dev; check the license on the component's page or repository and record it.
* 21st.dev: community components with different authors; record author, source URL and license per component in `docs/specs/third-party-components.md`.
* No component without a known license.

## Checklist before deploy

- [ ] Footer attribution on every page
- [ ] Product page link on product views
- [ ] Disclaimers 2 to 4 visible where needed
- [ ] Third party component list complete

---
Used by: Leonie (legal-privacy-advisor), Sam (security-engineer), Tess (tech-writer).
