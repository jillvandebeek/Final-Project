---
name: testing-web-apps
description: "Plans and writes GreenCart tests: a test plan from acceptance criteria, Vitest unit tests for scoring and mapping, integration tests for Netlify Functions with MSW and the docs/samples fixtures, React Testing Library component tests, Playwright end to end tests with axe on deploy previews, and exploratory tests with messy crowdsourced products. Use after a feature is built, before deploys, or when writing a test plan."
---
# Testing web apps

## Test plan format (`docs/reports/test-plan.md`)

| ID | Story | Level (unit, integration, component, e2e, manual) | Input | Expected | Status |

## Must have cases

* Grade from score at every threshold: 90, 89, 75, 74, 60, 59, 45, 44, 30, 29, 15, 14, and values above 100 or below 0.
* Explanation from the Nutella and Bio-Time fixtures matches doc 04 (35 D, 61 B).
* Basket worked example from the sustainability spec (weighted average, coverage, default weight flag, CO2).
* Alternatives: filters out same product, unknown scores and worse scores; fallback when fewer than 3; deduplication.
* OFF client: found, 404, HTML 503 (no retry), 429 then success, timeout, v2 names only, missing quantity.
* UI states: loading, not found, no score, estimate, rate limited, offline.
* Search fires only on submit.

## Tools

* Vitest + React Testing Library (query by role), MSW handlers that serve `docs/samples/*.json`.
* Playwright on the deploy preview URL, run with `--trace off` (turn it on only to debug a failure). `@axe-core/playwright` check on each main screen.
* No live OFF calls in automated tests.

## Exploratory charter ideas

Products with odd categories, no image, no quantity, A+ grade values (`a+` and `a-plus`), very long names, non food barcodes.

## Sign off

QA report `docs/reports/qa-<yyyy-mm-dd>.md`: what was tested, results, open bugs with severity, go or no go.

---
Used by: Felix (off-data-engineer), Kai (frontend-engineer), Aria (accessibility-specialist), Quinn (qa-engineer).
