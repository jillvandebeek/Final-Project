---
name: assessing-life-cycle-impact
description: "Applies life cycle assessment knowledge (stages, impact categories, functional units, Agribalyse, EU PEF single score, kg CO2e, packaging materials, environmental labels) to judge and phrase GreenCart's environmental statements honestly, including uncertainty. Use when checking an environmental claim, choosing a CO2 comparison, or explaining why a category scores high or low."
---
# Assessing life cycle impact

## Core concepts

* Life cycle stages in Agribalyse: agriculture, processing, packaging, transportation, distribution, consumption. The API gives `co2_<stage>` per stage and `co2_total`, in kg CO2e per kg of product.
* Agribalyse (ADEME and INRAE) gives 16 impact indicators combined with the EU PEF method into one score; Open Food Facts turns that into the 0 to 100 baseline. Every product in a category shares the baseline, which is why category matters most.
* Functional unit is 1 kg of product. Convert to a pack with `product_quantity`; say "per pack" or "per kg" explicitly.

## Honest communication

* Name the source: "Agribalyse estimate via Open Food Facts".
* Round: CO2 to one decimal in kg, or whole grams below 1 kg.
* Comparison: OFF's panel shows 911 g CO2e per 100 g as 4.7 km by petrol car, so about 0.19 kg CO2e per km. Use "about".
* Never claim "climate neutral", "zero impact" or that a label guarantees a lower footprint; labels give a bonus in the Green-Score method, nothing more.
* When `missing` lists inputs, the result is an estimate. When the category is generic, the baseline is less precise.

## Labels that earn the production system bonus

Organic (EU organic), fair trade, HVE, Label Rouge, Bleu Blanc Cœur, MSC and ASC (doc 04). Read them from `production_system.labels`; do not infer from `labels_tags` alone.

## Packaging

`packaging.score` is 0 to 100 (higher is better), `packaging.value` is the malus. Glass scored 81 for Nutella's jar; unknown material gives a bigger default malus (Bio-Time -10).

## Review checklist for a claim

- [ ] Traces to a field
- [ ] Unit and scope stated
- [ ] Uncertainty stated when data is missing
- [ ] No absolute or vague wording

---
Used by: Sven (sustainability-analyst).
