---
name: running-usability-tests
description: "Plans and runs small usability tests for GreenCart: tasks per journey, think aloud script, observation sheet, success and time metrics, severity rating of issues and a short findings report. Use when validating a prototype or deploy preview with users, or when the team disagrees about a design."
---
# Running usability tests

## Plan (5 participants find most big issues)

* Goal: what decision the test informs.
* Participants: students or shoppers in Belgium, mixed familiarity with eco labels.
* Setup: deploy preview on a phone, think aloud, about 20 minutes.
* Consent: no recordings without written consent; no personal data in the report.

## Task set

1. "Check how good this jar of spread is for the planet." (barcode 3017624010701)
2. "Find out why it gets this score."
3. "Find a greener option and put it in your basket."
4. "Your basket has three products. Which one should you swap first?"
5. "Look up a product by name." (search on submit)

## Measures

Task success (yes, with help, no), time on task, errors, a 1 to 5 confidence rating, and one open question: "What does the Green-Score mean to you now?"

## Severity

4 blocks the task, 3 major delay or misunderstanding, 2 minor, 1 cosmetic. Fix 4 and 3 before production.

Output: `docs/reports/usability-<yyyy-mm-dd>.md` with findings, severity, evidence and proposed fix per issue.

---
Used by: Priya (product-strategist), Bram (behavioral-economist), Lucas (ux-cx-designer), Aria (accessibility-specialist).
