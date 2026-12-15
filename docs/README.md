# GreenCart: Open Food Facts API research

Research for **GreenCart**, a sustainable grocery coach. Users search for a product or enter a barcode, see its Green-Score (formerly Eco-Score) and Nutri-Score, get a plain language explanation of the score (packaging, transport, ingredients), see greener alternatives from the same category, and build a basket with a total sustainability score.

Research done on 15 December 2026. Sources: the full Open Food Facts API documentation (https://openfoodfacts.github.io/openfoodfacts-server/api/ and all its tutorial and reference pages), the OpenAPI specifications, the Green-Score, terms of use and data pages on openfoodfacts.org, and about 30 live test requests against the production API.

## Contents

| File | What it covers |
| --- | --- |
| [01-api-overview.md](01-api-overview.md) | Versions (v2 vs v3.6), servers, authentication, User-Agent, CORS, SDKs, schema change log |
| [02-product-lookup-by-barcode.md](02-product-lookup-by-barcode.md) | Barcode endpoint, fields, barcode normalization, found / not found responses, errors, images |
| [03-search-categories-and-alternatives.md](03-search-categories-and-alternatives.md) | Structured search, full text search, categories and taxonomy, recipe for greener alternatives |
| [04-green-score.md](04-green-score.md) | Green-Score formula, grades, all fields, worked examples, plain language mapping, knowledge panels, missing data |
| [05-nutri-score-and-health-data.md](05-nutri-score-and-health-data.md) | Nutri-Score fields, missing data messages, official assets, product attributes |
| [06-rate-limits-polite-use-and-license.md](06-rate-limits-polite-use-and-license.md) | Rate limits, anti scraper restriction, caching, backoff, license and attribution, disclaimers |
| [07-greencart-build-plan.md](07-greencart-build-plan.md) | **How to build GreenCart**: architecture, each feature step by step, basket scoring, data model, caching, edge cases, build order |
| [08-live-test-log.md](08-live-test-log.md) | Every live request I made and what it showed |
| [09-agent-team-roles-and-skills.md](09-agent-team-roles-and-skills.md) | **Agent team for the proof of concept**: meta agent, orchestrator, business, domain, design, engineering and quality roles, with their skills |
| [agents/](agents/) | Agent registry (names, personalities, skills, knowledge folders), skills and knowledge guide, skill evaluations and the meta agent's change log. Agents live in `.claude/agents/`, skills in `.claude/skills/`, knowledge folders in `.claude/agent-memory/` |
| [samples/](samples/) | Real (trimmed) API responses |
| [official-docs/](official-docs/) | Offline copy of every documentation page read, plus the OpenAPI files |

## The ten things to remember

1. **No key, no sign-up for reading.** Just send a custom `User-Agent: GreenCart/1.0 (contact email)`. From a browser use `X-User-Agent`, or call through our own backend.
2. **Eco-Score is now called Green-Score**, with 7 grades A+ to F. In API v3.1 and later the fields are `environmental_score_grade` / `environmental_score_score` / `environmental_score_data`; v2 and plain v3 still return `ecoscore_*`. Read both names in code.
3. **Product lookup:** `GET /api/v3.6/product/{barcode}.json?fields=...&cc=be&lc=en`. A missing product gives HTTP 404 in v3.6 (HTTP 200 with `status: 0` in v2). The server normalizes barcodes itself.
4. **Always use `fields=`.** Dotted paths like `environmental_score_data.adjustments` work.
5. **Search exists only in v2** (`/api/v2/search`, filters only) and in the legacy full text `/cgi/search.pl?search_terms=...&json=1`. Search-a-licious is the future full text search.
6. **Keep searches simple.** Live tests: OR filters (`a|b`) and Green-Score tag filters were blocked for anonymous users (HTTP 503 HTML "login required" page). Sorting by Green-Score on the server was not reliable. Fetch one category page and **filter and sort in our own code**.
7. **Rate limits:** 15 product reads and 10 searches per minute per IP. **No search as you type.** Cache everything, batch basket refreshes (`search?code=a,b,c`), back off on 429 and 5xx.
8. **The "why" is in the data:** Green-Score = category life cycle score (Agribalyse, 0 to 100) + bonuses and penalties for labels (+20 max), origins and transport (up to +15, -5 to +5), packaging (down to -15) and threatened species like palm oil (-10). All values are in `environmental_score_data.adjustments`, CO2 per stage in `environmental_score_data.agribalyse`.
9. **Data has gaps.** Use `states_tags`, `misc_tags` and `environmental_score_data.missing` to explain missing or estimated scores. Show the experimental disclaimer for users outside France (so for Belgium).
10. **License:** ODbL (database), DbCL (contents), CC BY-SA (images). Attribution with a link to openfoodfacts.org or the product page is required; derived databases must be shared alike.
