# Environmental claims review: first draft (2026-12-15)

Reviewer: Sven (sustainability-analyst). Reference: `docs/specs/green-score-rules.md` (my spec).

## Verdict: APPROVED WITH CHANGES

The numbers are right. Every worked example I checked comes out exactly as the spec says, in the code, in the tests and on the rendered screens. The disclaimers D1 to D6 are present and correctly placed. No forbidden word or causal label claim appears anywhere. There are three must fix items before release: one wording issue that makes a false statement on screen (the "No effect" marker), one rule violation in the best swap calculation (it mixes the Belgian and world bases), and one gap on the About page (the best swap method is not explained).

---

## 1. Must fix (blocking release)

### M1. "No effect" is false for two neutral cases (Wren, Kai)

My `neutral` marker (spec 2.1) means "the effect is 0 **or moderate**". Wren's single label "No effect" is only true for the zero case. Two parts use `neutral` for a non zero effect:

* Category average of grade C (spec 2.2). Bio-Time's baseline is 51/100 and is the starting point of the whole score. Calling it "No effect" is false.
* Packaging with a penalty of 6 to 9 points (spec 2.5). A row reading "No effect" next to "−8" contradicts itself.

| File | Current | Required |
| --- | --- | --- |
| `src/content/copy.en.ts`, `greenScore.markers` | one text per marker, `neutral: "No effect"` for every part | Keep `neutral: "No effect"` for labels, origins and biodiversity. Add part specific neutral texts: baseline neutral → **"Moderate"**, packaging neutral → **"Medium impact"** (for example `markers.neutralByPart: { baseline: "Moderate", packaging: "Medium impact" }`). |
| `src/features/product/WhyThisScore.tsx` line 165 (`gs.markers[marker]`) | picks the text by marker only | picks the text by marker **and** part kind: if the marker is `neutral` and the part is `baseline` or `packaging`, use the part specific text. The visible and the accessible text must be the same. |
| `src/content/copy.en.ts`, About `why-this-score` list item 2 | "“No effect” is used when data is known but adds or takes off nothing, for example when no label was found." | Intent: "No effect" is used when data is known and adds or takes off nothing, for example when no label was found. A category average of grade C is marked "Moderate". Packaging with a penalty of 6 to 9 points is marked "Medium impact". (Item 3 can then be merged into this one.) |
| `docs/specs/copy.md` 7.1 rationale | "“Positive / Negative / No effect / Unknown” is always true." | Update to match the per part texts above. |

Test (Kai): Bio-Time full data (GS-E4) renders "Moderate" on the category row; a packaging value of −8 renders "Medium impact"; Nutella labels (0) still render "No effect".

Answer to Wren's question: **"No effect" for origins at 0 points is confirmed**, with two conditions that the code already meets: (a) only when there is no `origins_are_100_percent_unknown` warning (Bio-Time has the warning and correctly shows "Unknown" with "No adjustment was applied"); (b) "The origins of the ingredients do not change the score (0 points)" is about the net value, which is correct even if transport and policy would cancel each other out.

### M2. Best swap compares a Belgian score with a world score (Kai, Ada for the model)

Spec 5.2 rule 5 and 3.4: compare only on the same basis. `bestSwapFor` in `shared/domain/basket.ts` computes

```
gain = (alt.greenScore − item.snapshot.greenScore) × w / W
```

`alt.greenScore` is a **world** score (alternatives list, spec 3.4, Otto's decision), while `item.snapshot.greenScore` is the item's **display** score, usually Belgian. For Nutella both are 35, so the screens are right by coincidence. For Oxfam Choco nut (Belgium 53, world 50) with a top alternative at world 58, in a basket where Oxfam is 400 of 800 g:

* current code: (58 − 53) × 400 / 800 = **2.5**
* correct, same basis: (58 − 50) × 400 / 800 = **4.0**

In worse cases the mixed difference can even go negative and hide a valid swap. "About" in the copy covers rounding, not a wrong basis.

| File | Current | Required |
| --- | --- | --- |
| `shared/model.ts`, `BasketSnapshot.topAlternative` | `{ code, name, greenGrade, greenScore }` | add `scoreGain: number` (the world vs world gain from `Alternative.scoreGain`) |
| `shared/domain/basket.ts`, `topAlternativeFrom` | copies `greenScore` only | also copies `first.scoreGain` |
| `shared/domain/basket.ts`, `bestSwapFor` | `(alt.greenScore − item score) × w / W` | `alt.scoreGain × w / W`. Keep the rest: round to 0.1, minimum 1.0, tie on the higher alternative score, then basket order; new score = `shown(raw + gain)` with "about". |
| `shared/domain/basket.test.ts` | no mixed basis case | add the Oxfam case above (expect gain 4.0). GS-B1 stays 52 → about 59 C, GC-08 screen case stays 48 → about 58 C, because Nutella's world and Belgian scores are both 35. |

Old snapshots without `scoreGain`: treat them as "no top alternative" until the alternatives are fetched again (do not fall back to the mixed formula). I will update spec 4.6 to say "gain from the alternatives list, same basis".

### M3. The About page does not explain the best swap (Wren)

Spec section 4 says the basket method is ours and MUST be explained on the About page; the best swap (4.6) is part of it. The `basket-method` section covers weight, coverage, default weight, ml and grade rounding, but not the swap.

| File | Current | Required |
| --- | --- | --- |
| `src/content/copy.en.ts`, About `basket-method` list | no item on the swap | Add an item. Intent: "Biggest basket improvement": for each product we take the first greener alternative and assume you buy the same number of units of the same weight. We show the swap that raises the basket score most, only when it adds at least 1 point. The new score is shown as "about", because alternatives use the general Green-Score. We do not promise a CO2 saving for a swap. |
| `docs/specs/copy.md`, About `#basket-method` summary | same gap | same addition |

---

## 2. Verified and approved

### 2.1 Numbers (code, tests, screens)

| Case | Spec | Code / test | Screen |
| --- | --- | --- | --- |
| Nutella explanation | 42 + 0 − 5 − 2 + 0 = 35, D; markers negative, neutral, unknown, positive, neutral | `explanation.test.ts` GS-E1 | identical equation and markers on `03-product-375.png` |
| Nutella CO2 | 3.644 → about 3.6 kg CO2e, about 19 km | GS-E2 | "About 3.6 kg CO2e ... 19 km" |
| Nutella CO2 stage | agriculture 88% | GS-E1 | shown |
| Bio-Time | 51 + 20 + 0 − 10 + 0 = 61, B; v3.6 only: no equation | GS-E4, GS-E5 | n/a |
| Oxfam | Belgian equation 53, palm oil −10, origins +3 | GS-E6 | n/a |
| Example F | 52 C, 2 of 3, 9.7 kg, 51 km, Bio-Time 62%, swap → about 59 C | GS-B1 | n/a |
| Example G | 43 D, weight note, 8.2 kg, 43 km, Nutella 56% | GS-B2 | n/a |
| Screen basket (Nutella 400 g + Bio-Time 400 g) | (35 × 400 + 61 × 400) / 800 = 48 C; 3.644 + 3.026 = 6.67 → about 6.7 kg, 35.1 → about 35 km; Nutella 54.6% → 55%; swap to world 55: +10 → about 58 C | GC-08 c2 test | all values match `04-basket-375.png` |
| Alternatives | world vs world, gains +20, +19, +11, +7 against 35; "from D to C"; organic label as a fact | GS-A3, GS-A4 and guardrail tests | matches the screen |
| Edge cases | GS-B3 to B12, GS-E8 to E12, GS-A6 to A15 | present | |

### 2.2 Felix's live finding and the mapper

`server/off/map.ts` reads the world grade and score from `environmental_score_data.grades.world` / `scores.world` first, then the top level fields, and the Belgian values from `grades.be` / `scores.be`. That is correct given finding L5 (with `cc=be` the top level `environmental_score_score` is the Belgian score), and it keeps the alternatives comparison world vs world. Test "live L5" covers it. The product page then shows "This product scores 35/100 on the same basis" plus the basis note above the list: honest and approved.

### 2.3 Orchestrator decisions

* Alternatives world vs world: approved (spec 3.4 default).
* Best swap shown as "about N": approved, together with M2.
* No alternatives list without a Green-Score (P10): approved (spec 3.3).
* Category row "No category data available, so we cannot show the starting score." with marker Unknown: approved. It deviates from my spec 2.2 ("hide part 1") but is honest and the equation is still hidden. I will align the spec.

### 2.4 Copy

* Disclaimers: D1 (banner once, inline note, OFF quote on About), D2 (Estimate tag next to the badge, always visible, plus the line), D3 (footer), D4 (next to every CO2 figure on product and basket), D5 (About basket section), D6 (footer, data source, About): all present.
* Do not use table in `copy.md`: covers all of my spec 5.2 forbidden list and more. No hits in `copy.en.ts` in an environmental sense ("local storage" in the privacy section is not a claim).
* Labels are always "has the label(s) ... gives a bonus in the Green-Score method", never a cause. `whatIsBetter` lists facts side by side. Approved.
* "Greener alternatives" as a heading is acceptable because the next sentence defines it ("at least 5 points higher").
* Basket: "Basket score", "GreenCart's own calculation, not an official Green-Score", coverage always shown, estimate tag: approved.
* About page method summary (Wren's question): approved apart from M1 and M3. It correctly lists my choices: impact words for the category average, "medium impact" band, estimate when any data is missing, sum only when it adds up, minimum gain 5, same basis, default 500 g, ml as g, grade from the rounded score, 0.19 kg CO2e per km with its derivation.

---

## 3. Nice to have (not blocking)

| # | File | Current | Suggested |
| --- | --- | --- | --- |
| N1 | `src/content/copy.en.ts` About `green-score` list, packaging item | "This is usually a penalty." | "It can only lower the score (by up to 15 points) or leave it unchanged." (doc 04: packaging down to −15, never a bonus) |
| N2 | `src/content/copy.en.ts` About `co2` paragraph 1 | "labels, origins or packaging bonuses do not change it" | "the bonuses and penalties for labels, origins, packaging and threatened species do not change it" (packaging is a penalty) |
| N3 | `src/content/copy.en.ts` `greenScore.baseline.text` | "and it explains most of the final score" | "and this usually explains most of the final score" (true in general per doc 04, not guaranteed for every product) |
| N4 | `src/features/product/WhyThisScore.tsx` line 177 | pack text from `quantityText`, which shows "400.0 g" on screen | Tidy "400.0 g" to "400 g" (strip a trailing ".0"). Keep `quantityText` as the source, so ml products are not called grams. |
| N5 | `server/off/map.ts` `mapGreen` | `origins` uses `values.be` whenever it exists, also when the display basis is world | Use `values.be` only when `display.basis === "be"`, else `value` (spec 2.1 context rule). Today the only effect is a hidden equation, so no false claim. |
| N6 | `src/content/copy.en.ts` About `why-this-score` paragraph 1 | the list of parts skips the CO2 stage line | add "where most of the carbon footprint comes from" |
| N7 | `shared/domain/explanation.test.ts` | GS-E7 (BOERINNEKE, Belgian 57 C, origins +17) missing | add it; it is the only fixture with a positive Belgian origins bonus |
| N8 | Basket ring and grade chip (`04-basket-375.png`) | custom C chip, not the official badge | fine as is; keep it visually distinct from the official Green-Score badge (Iris), as it already is |

---

## Report
Status: done
What I did: Reviewed every environmental string in `src/content/copy.en.ts` and `docs/specs/copy.md` (Green-Score, explanation, alternatives, basket, CO2, About, D1 to D6, do not use table), the implementation of my rules in `shared/domain/explanation.ts`, `basket.ts`, `alternatives.ts`, `grade.ts`, `server/off/map.ts` and their tests, and the rendered product and basket screenshots. Recomputed Nutella (35 D, 3.6 kg, 19 km), Bio-Time (61 B), examples F and G, the screen basket (48 C, 6.7 kg, 35 km, 55%, swap about 58 C) and the alternatives gains: all match.
Files created or changed: `docs/reports/claims-sustainability-2026-12-15.md` (this report); `.claude/agent-memory/sustainability-analyst/MEMORY.md` (learnings).
Decisions and assumptions: "No effect" confirmed for origins at 0 without the unknown warning. Orchestrator decisions on world vs world, "about N", no list without a score and the "no category data" row are accepted. The best swap must use the same basis gain (`scoreGain`), not the alternative's world score minus the item's Belgian score.
Open questions for the orchestrator or user: None blocking. Please confirm that Kai and Ada may add `scoreGain` to `BasketSnapshot.topAlternative` (storage shape from ADR 003).
Risks / follow ups for other roles: Wren: M1 copy, M3 About item, N1 to N3, N6. Kai: M1 marker selection, M2 formula and test, N4, N7. Ada: M2 model change (ADR 003 snapshot shape). Felix: N5. Quinn: add the M1 and M2 test cases to the plan. Sven (me): update spec 2.2 (baseline row without data) and 4.6 (gain from the alternatives list, same basis), and re-review after the fixes.
