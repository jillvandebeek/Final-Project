# Nutrition claims review, first draft (2026-12-15)

Reviewer: Nora (nutrition-expert). Reference: `docs/specs/nutrition-rules.md` (first draft). Scope: every Nutri-Score statement in the first draft, the guardrail and the badge rendering. Review only, no code or copy was changed.

## Verdict: APPROVED WITH CHANGES

The draft follows the nutrition rules closely. Wording is neutral, there is no food shaming, no health or diet claim, no allergen, NOVA or diet label text is rendered, and the guardrail logic is correct at every fallback tier. Four changes are required before release and one check must be done on the deploy preview. None of them is large.

## 1. Must fix

| Id | Owner | File | Current text or logic | Required text or logic |
| --- | --- | --- | --- | --- |
| M1 | Wren (copy), Kai (none) | `src/content/copy.en.ts` `nutriScore.gradeDescriptors` and `docs/specs/copy.md` section 8.1 | b: "Second of the five grades"; d: "Fourth of the five grades" | b: "Second highest of the five grades"; d: "Second lowest of the five grades". Keep a, c, e as they are ("Highest of the five grades", "Middle of the five grades", "Lowest of the five grades"). Reason: "second" and "fourth" do not say from which end the user counts; the symmetric set does, and stays parallel, neutral and free of praise or blame. |
| M2 | Felix (logic), Wren (copy), Kai (render) | `server/routes/alternatives.ts`, `shared/contracts.ts` (`AlternativesResponse`), `src/content/copy.en.ts` `alternatives.P11.none` and `alternatives.P9.fewNote`, `src/features/product/Alternatives.tsx` | When the guardrail removes products, the UI still says "No product we found scores at least 5 points higher." or "Only N products in this category score clearly higher." The integration test `tests/integration/off-routes.test.ts` line 241 proves the case: candidates with Green-Score 80 and 75 exist, both removed by the guardrail, and the user is told that no product scores higher. That statement is false. | Felix: add `excludedByNutri: number` to the response, the count of distinct products (by name plus brand) that passed the Green-Score gain filter but were removed by guardrail case G1, over all tiers. Wren: when `excludedByNutri > 0`, use a variant whose intent is: "We also found {n} product(s) with a higher Green-Score, but their Nutri-Score is two or more grades lower than this product's, so we do not list them." Neutral, no "unhealthy", no warning icon. Kai: render it under P11 or under the P9 few note. When `excludedByNutri` is 0 the current texts stay. I will add this intent to my spec as `ALT_NS_EXCLUDED_NOTE` (section 4.4) once Otto confirms. |
| M3 | Kai | `src/features/product/NutriDetails.tsx` `MissingGreenScore`, line 93 | `const both = product.nutri.status !== "known";` A product with no Green-Score and a not applicable Nutri-Score (for example water) gets P7b: "Open Food Facts does not have enough data yet to give this product a Green-Score or a Nutri-Score." That presents an exempt product as missing data (spec 2.2 rule 6). | `const both = product.nutri.status === "unknown";` Not applicable then falls back to the P6 intro, and the Nutri-Score section already shows `nutriScore.notApplicable`. Add a test with status not-applicable plus no Green-Score. |
| M4 | Kai | `src/features/product/NutriDetails.tsx` lines 76 and 77 | `ns.source` (NS_SOURCE) and `ns.disclaimer` (NS_DISCLAIMER) are inside the collapsed details panel, so on first view the grade is shown without saying that Open Food Facts calculates it and that it is not medical or dietary advice (see the screenshot: only NS_WHAT is visible). Spec 2.1 marks NS_SOURCE as "Always". | Move both paragraphs out of the panel: render them after NS_WHAT and the reason line, before the "Show Nutri-Score details" button. Keep the disclaimer as caption text, once. The fibre and formula notes, nutrient levels, NS_HOW and NS_VERSION may stay in the panel. |

### Must verify before release (no code change expected)

| Id | Owner | Check |
| --- | --- | --- |
| V1 | Quinn, Kai | In the screenshot `03-product-375.png` the Nutri-Score tile shows no official logo, only the text line, and the alternative cards show the text "Nutri-Score E" instead of the logo. The Green-Score tile also shows our fallback chip, and the product photo is a placeholder, so the screenshot environment most likely had no access to `static.openfoodfacts.org`. The fallback itself behaves exactly as the rules ask (plain text, no homemade Nutri-Score badge). On the Netlify deploy preview, confirm tests B1 and B2: `nutriscore-e-new-en.svg` for Nutella and `nutriscore-unknown-new-en.svg` for Bio-Time load, and the CSP `img-src` (already allows `static.openfoodfacts.org`) does not block them. Attach a screenshot with the real logos to the QA report. |

## 2. Nice to have

| Id | Owner | File | Current | Suggested |
| --- | --- | --- | --- | --- |
| N1 | Wren | `src/content/copy.en.ts` About `nutri-score` block 4 (line 1205) and `docs/specs/copy.md` section 14 | "When data is missing, we show the Nutri-Score as unknown and say what is missing." | "When data is missing, we show the Nutri-Score as unknown and, when Open Food Facts tells us, say what is missing." Reason: `NS_UNAVAILABLE` names nothing, so the current sentence promises more than the app does. |
| N2 | Felix | `shared/domain/grade.ts` `normaliseNutriGrade` | An unexpected value (for example "f") becomes unknown silently. | Log it once (server side, no user data), as spec 1.2 and test N9 ask, so new OFF values are noticed. |
| N3 | Kai | `src/features/product/Alternatives.tsx` `nutriLine` | `current.nutri.grade as NutriGrade` is cast without a check for the "better" and "one_lower" cases. | If either grade is null, return the empty string (badge only), so a mismatch between page data and route data can never print "compared with null". |
| N4 | Wren, Kai | `src/content/copy.en.ts` `search.R2.nutriUnknown` | Key is not used; search rows use `nutriAlt` from `nutriScore`. | Remove it, so there is one source for the unknown wording. |

## 3. What I checked and approve

### Copy (`src/content/copy.en.ts`, `docs/specs/copy.md`)

* NS_WHAT, NS_HOW, NS_VERSION, NS_SOURCE, NS_NOT_APPLICABLE and NS_DISCLAIMER match spec 2.1 and use only facts from our docs. No section 2.3 facts are used, as Otto decided.
* Unknown reasons `NS_MISSING_BOTH` to `NS_UNAVAILABLE` match spec 1.3. The added clause "so no Nutri-Score can be calculated yet" on `NS_MISSING_NUTRIENT` is correct, because the line only appears when there is no grade.
* Notes `NS_NOTE_FIBRE` and `NS_NOTE_OLD_FORMULA` match spec 1.4. `NS_NOTE_FVL_ESTIMATE` exists as copy but is never returned by the logic, which is what I asked for.
* Grade descriptors: approved after M1. I prefer this ordinal set over Option B ("Grade A on a scale from A (best) to E (lowest)"), because Option B repeats the letter after "Nutri-Score A:", is longer for screen readers and puts the word "best" on every line. I also agree with not using OFF's "Lower nutritional quality" for E only, because the set would no longer be parallel.
* Alternative card lines `ALT_NS_BETTER`, `ALT_NS_SAME`, `ALT_NS_ONE_LOWER`, `ALT_NS_UNKNOWN`, `ALT_NS_NOT_APPLICABLE` and the empty `ALT_NS_NO_COMPARISON` match spec 4.4. Using the same neutral sentence for better and one lower is fine; nothing says "healthier".
* About page: the guardrail sentence and the Nutri-Score section are accurate (apart from N1). "Never combine them into one score" matches spec 2.2 rule 5.
* Word scan for spec 2.2 (healthy, healthier, unhealthy, bad, junk, guilt, treat, clean, avoid, limit, diet, disease, weight in a body sense, safe for): no hit in any Nutri-Score or alternative string. Checks C1 to C4, C6 and C7 pass; C5 passes after M4.

### Logic

* `shared/domain/grade.ts` `normaliseNutriGrade`: fallback to `nutrition_grades` only when `nutriscore_grade` is absent or empty, trim, lowercase, not applicable, unknown for anything else. Matches spec 1.2 (status "known" equals "graded" in the spec).
* `shared/domain/nutri.ts` (Kai): `nutriReason` follows the order of spec 1.3 exactly, first match wins, only for status unknown. `nutriNotes` only for graded products; the formula regex shows a note only when the 2021 and 2023 letters differ; the displayed grade stays `nutriscore_grade`. `nutrientLevelRows` keeps the order fat, saturated fat, sugars, salt and returns nothing for an empty object, so the block is hidden.
* `server/off/map.ts` keeps only the level values low, moderate and high and drops others. Spec 1.5 said "show as given". I accept the stricter behaviour (it never hides a documented value and avoids printing unknown strings) and will align my spec; no change needed.
* `shared/domain/alternatives.ts` (Felix): `compareNutri` implements G1 to G7 correctly (exclude at two or more grades lower, unknown and not applicable kept and flagged, no comparison when the original has no grade). The guardrail runs inside `rankAlternatives` over the accumulated candidates of every tier, so an excluded product can never come back at a later tier (G12, G13). The tie breaker puts better Nutri-Scores first after an equal Green-Score, unknown and not applicable rank equal and last, then `code` ascending. Nutri-Score never overrides a Green-Score difference. Unit tests cover G1 to G7.

### Rendering

* `src/components/scores/badges.tsx`: transition logos `nutriscore-{grade|unknown|not-applicable}-new-en.svg`, then the older unknown and not applicable file names, then plain text. No homemade Nutri-Score badge, no recolouring. Alt text "Nutri-Score E", "Nutri-Score unknown", "Nutri-Score not applicable". In the product tile the badge is decorative because the visible line "Nutri-Score E: ..." carries the meaning; that is correct.
* Nutrient level rows: plain text "Fat: high" with no colour, icon or alarm styling, with the source line "Per 100 g, from Open Food Facts." This meets spec 1.5 and 2.2 (never colour alone, no shaming). The fruit, vegetable and legume note is correctly absent.
* No allergen, NOVA, palm oil or vegan data is rendered anywhere in `src/` (C6).

### Screenshot `03-product-375.png` (Nutella, 375 px)

* Nutri-Score tile: "Nutri-Score E: Lowest of the five grades", calm styling, no red or warning icon. Good.
* Nutri-Score section: only NS_WHAT is visible while collapsed, which is why M4 is needed.
* Alternative cards: Green-Score first, Nutri-Score as text, line "Same Nutri-Score (E)." on all four cards, which matches worked example 6.3 (original E, nothing excluded). Logo loading: see V1.

## Report
Status: done
What I did: Reviewed every Nutri-Score statement in `src/content/copy.en.ts` and `docs/specs/copy.md` (sections 8, 9 and 14), the logic in `shared/domain/nutri.ts`, `shared/domain/grade.ts`, `shared/domain/alternatives.ts`, `server/off/map.ts`, the rendering in `src/components/scores/badges.tsx`, `src/features/product/NutriDetails.tsx`, `ScoresBlock.tsx`, `Alternatives.tsx`, and the product page screenshot, against `docs/specs/nutrition-rules.md`. Decided on Wren's grade descriptors.
Files created or changed: `docs/reports/claims-nutrition-2026-12-15.md` (this report); `.claude/agent-memory/nutrition-expert/MEMORY.md` (learnings).
Decisions and assumptions: Ordinal descriptor set approved with the M1 change; Option B rejected. Dropping unknown nutrient level values in the mapper is accepted. I assume the missing logos in the screenshot come from the screenshot environment having no network, because the product photo and Green-Score logo are missing too.
Open questions for the orchestrator or user: Confirm M2 (new `excludedByNutri` field and the `ALT_NS_EXCLUDED_NOTE` intent) so I can add it to my spec and Wren can write the copy.
Risks / follow ups for other roles: Wren: M1, M2 copy, N1, N4. Kai: M3, M4, N3, M2 rendering. Felix: M2 field, N2. Quinn: V1 on the deploy preview, plus tests for M2 (guardrail removes all or some candidates) and M3 (not applicable without Green-Score). Sven: M2 touches his P9 and P11 texts, please confirm the wording with Wren. Leonie: Nutri-Score trademark conditions are still open from my spec section 9.

Nora (nutrition-expert)
