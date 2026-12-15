---
name: managing-product-backlog
description: "Turns GreenCart ideas into a prioritised proof of concept backlog with user stories, testable acceptance criteria, MoSCoW priorities and success metrics, and guards the PoC scope. Use at project start, at the start of each feature, when writing acceptance criteria, or when a scope question comes up."
---
# Managing the product backlog

## PoC scope (from CLAUDE.md)

In: barcode lookup, name search on submit, Green-Score and Nutri-Score with explanation, 3 to 5 greener alternatives, basket with weighted score, coverage and CO2, Netlify deploy.
Out: accounts, writing to Open Food Facts, native apps, payments. Anything else is a proposal for the orchestrator.

## Story format

```
ID: GC-<n>   Priority: Must | Should | Could | Won't (PoC)
As a <shopper type>, I want <goal>, so that <benefit>.
Acceptance criteria (Given / When / Then):
1. Given ..., when ..., then ...
Edge cases: not found, no score, missing quantity, rate limited, offline
Depends on: <specs or stories>
```

Every criterion must be testable by QA without guessing. Include at least one edge case from `docs/07-greencart-build-plan.md` section 6.

## Prioritising

Order by: core loop first (lookup, score, explanation), then alternatives, then basket, then search, then extras (camera, preferences, languages), following the build order in doc 07 section 7.

## Success metrics for the PoC

* Time from barcode entry to score under 2 seconds with a warm cache.
* At least 3 alternatives for the test barcodes in doc 07 section 9.
* Every explanation part maps to a field in `environmental_score_data`.
* No OFF rate limit errors during the demo.

Output: `docs/specs/product-backlog.md`.

---
Used by: Otto (orchestrator), Priya (product-strategist), Quinn (qa-engineer).
