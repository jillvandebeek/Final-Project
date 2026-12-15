---
name: finding-greener-alternatives
description: "Finds 3 to 5 greener alternatives for a product: picks the most specific useful en: category, runs one v2 search with the Belgium filter, filters and sorts in code by Green-Score with a Nutri-Score guardrail, falls back to a broader category, deduplicates and explains what is better. Use when specifying, coding or testing the alternatives feature."
---
# Finding greener alternatives

Source: `docs/03-search-categories-and-alternatives.md` (recipe) and doc 07 section 3.5.

## Steps

1. Category: from `categories_tags`, drop non `en:` tags and noise (`de:Other`), drop very general ones (`en:plant-based-foods-and-beverages`, `en:beverages`, `en:breakfasts`, `en:snacks`). Take the most specific remaining tag (usually the last `en:`).
2. Search: `/api/v2/search?categories_tags={cat}&countries_tags=en:belgium&page_size=50&fields=code,product_name,brands,ecoscore_grade,ecoscore_score,nutriscore_grade,image_front_small_url,product_quantity,labels_tags`.
3. Filter in code: numeric `ecoscore_score`, not the same `code`, score higher than the product (the sustainability spec sets the minimum gain).
4. Health guardrail (owned by nutrition-expert): do not suggest an alternative with a clearly worse Nutri-Score; use Nutri-Score as the tie breaker.
5. Sort by Green-Score descending, then Nutri-Score. Deduplicate by normalised name plus brand. Take the top 3 to 5.
6. Fewer than 3: drop the country filter; still fewer: go one category up via taxonomy parents.
7. Cache `alt:{category}:{country}` for 24 hours.
8. Explain each: "+26 points, organic and fair trade labels".

## Never

* Use OR filters or `ecoscore_tags` filters (blocked for anonymous users).
* Trust server side sorting by Green-Score.
* Show products without a known score as "greener".

## Example

Nutella (D, 35) in `en:hazelnut-spreads` with Belgium gave Bio-Time organic (B, 61) and Oxfam Choco nut (C, 50).

---
Used by: Sven (sustainability-analyst), Nora (nutrition-expert), Bram (behavioral-economist), Felix (off-data-engineer), Quinn (qa-engineer).
