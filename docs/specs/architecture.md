# GreenCart architecture (first draft)

Owner: Ada (solution-architect). Status: accepted for the first draft, 15 December 2026.
Decisions are recorded in [adr/](adr/): [001 stack and hosting](adr/001-stack-and-hosting.md), [002 OFF proxy and caching](adr/002-off-proxy-and-caching.md), [003 basket without a server endpoint](adr/003-basket-in-localstorage-without-endpoint.md).

Domain formulas are not defined here. They live in `docs/specs/green-score-rules.md` (Sven), `docs/specs/nutrition-rules.md` (Nora) and `docs/specs/product-backlog.md` (Priya); the contracts below were aligned with those three specs on 15 December 2026. UX states: `docs/specs/ux-flows-and-states.md`; visual tokens: `docs/specs/ui-visual-spec.md`.

## 1. Overview

```mermaid
flowchart LR
  subgraph Browser
    UI[React app<br/>React Query cache] --- LS[(localStorage<br/>basket snapshots)]
  end
  subgraph Netlify
    CDN[Netlify CDN<br/>durable cache] --> FN[Function api.ts<br/>server/router.ts]
    FN --- MEM[(memory cache<br/>+ token buckets)]
  end
  UI -- "GET /api/*" --> CDN
  FN -- "User-Agent, fields=, cc=be<br/>throttle, retry, JSON check" --> OFF[world.openfoodfacts.org]
```

* The browser only talks to our `/api/*`. It never calls Open Food Facts (OFF) and never sees raw OFF field names.
* One Netlify Function (`netlify/functions/api.ts`) serves every `/api/*` route through `server/router.ts`. One function means one shared memory cache and one throttle per warm instance.
* Caching in three layers: browser (React Query, 5 min, plus `Cache-Control: max-age=300`), Netlify CDN (`Netlify-CDN-Cache-Control`, 24 h, shared by all users), function memory (TTLs from docs/07 section 5, stale on error).
* The basket lives in `localStorage` as product snapshots and is scored in the browser. No basket endpoint (ADR 003).

## 2. Stack (confirmed, ADR 001)

Versions are the ones installed on 15 December 2026 (see `package.json`). Node 22 (`.nvmrc`, `engines >=22.12`, required by `@netlify/functions` 7 and MSW 3).

| Package | Why it is here |
| --- | --- |
| `react`, `react-dom` 19 | UI; 21st.dev and React Bits are React sources |
| `react-router` 8 (declarative `BrowserRouter`) | Real URLs per product (`/product/:code`): back button, deep links, Playwright navigation |
| `@tanstack/react-query` 5 | Server state: loading, error and cache per query without hand written state code; avoids repeat calls that cost OFF budget |
| `motion` 15 | Micro interactions (stack rule); `MotionConfig reducedMotion="user"` is set in `src/main.tsx` |
| `clsx`, `tailwind-merge` | The shadcn `cn()` helper |
| dev: `vite` 8, `@vitejs/plugin-react`, `typescript` 7 (strict) | Build and types |
| dev: `tailwindcss` 4 + `@tailwindcss/vite` | Styling, shadcn conventions through CSS variables (`components.json`, `src/index.css`) |
| dev: `vitest` 5, `jsdom`, Testing Library, `msw` 3 | Unit, component and function integration tests, all network mocked |
| dev: `@playwright/test`, `@axe-core/playwright` | End to end and accessibility checks (browsers installed on demand) |
| dev: `@netlify/functions` | Types for the function `Config` only |

Not added, on purpose: no state library (React Query plus one `useBasket` hook is enough), no zod (tolerant hand written readers in the mapper), no ESLint yet (typecheck with `strict` and `noUncheckedIndexedAccess` catches most issues; propose it later if reviews show a need), no Netlify Blobs (ADR 002), no Netlify CLI as a dependency (heavy; use `npx` when needed). Shadcn components are copied in with the shadcn CLI when Kai needs them, so their peer packages arrive with them.

**Dependency rule for the first draft:** `package.json` and `package-lock.json` are frozen. Felix, Kai and Nina ask Otto for a new dependency with a one line reason; Otto applies them one at a time so parallel work does not collide on the lockfile.

## 3. Project layout and ownership

```
.
├── index.html                   Kai
├── src/                         Kai (frontend only; may import @shared, never server/)
│   ├── main.tsx                 providers: React Query, MotionConfig, BrowserRouter
│   ├── App.tsx                  shell and routes
│   ├── index.css                Tailwind and tokens (values from Iris)
│   ├── lib/api.ts               typed client for /api/* (contract: shared/contracts.ts)
│   ├── lib/utils.ts             cn()
│   ├── lib/basket-storage.ts    (to create) safe read and write of localStorage
│   ├── features/                (to create) search/, product/, alternatives/, basket/, about/
│   ├── components/ui/           shadcn, 21st.dev and React Bits components
│   ├── components/layout/       SiteFooter (attribution and disclaimers), header
│   └── content/copy.en.json     all user facing text (wording owner: Wren)
├── shared/                      used by BOTH frontend and server; pure, no I/O, no OFF names
│   ├── contracts.ts             Ada: routes, response bodies, error model, limits
│   ├── model.ts                 Ada: Product, ProductSummary, Alternative, basket types
│   ├── validation.ts            Ada: barcode and query rules
│   └── domain/
│       ├── grade.ts             Ada: grade normalising, thresholds, badge slug
│       ├── alternatives.ts      Felix: pickCategories, rankAlternatives
│       ├── basket.ts            Kai: scoreBasket
│       ├── explanation.ts       Kai: buildExplanation (structured parts, no sentences)
│       └── nutri.ts             Kai: nutriReason, nutriNotes
├── server/                      Felix (Node only; the only place raw OFF data exists)
│   ├── router.ts                route table and input validation (Ada drafted)
│   ├── http.ts                  jsonResponse, errorResponse, cache header policies
│   ├── config.ts                env vars
│   ├── routes/                  product.ts, search.ts, alternatives.ts
│   └── off/                     endpoints.ts (exact URLs and fields), client.ts, map.ts, types.ts, cache.ts, throttle.ts
├── netlify/functions/api.ts     Felix (code) and Nina (config): the single function entry
├── dev/api-dev-plugin.ts        Nina: serves /api/* inside `vite` dev
├── netlify.toml                 Nina
├── tests/
│   ├── setup.ts, msw/server.ts  Ada
│   ├── msw/off-handlers.ts      Felix: fake OFF from docs/samples
│   ├── msw/api-handlers.ts      Kai: fake /api/* for component tests
│   ├── integration/             Felix: router and route tests with MSW
│   └── e2e/                     Quinn: Playwright and axe
└── vite.config.ts, vitest.config.ts, tsconfig*.json, playwright.config.ts, components.json
```

Unit tests sit next to the file they test (`grade.test.ts`). Tests in `src/` run in jsdom, everything else in node (`vitest.config.ts` projects).

**Compile time boundary:** `tsconfig.app.json` includes only `src/` and `shared/`. Raw OFF types live in `server/off/types.ts`, so the frontend cannot import them. `shared/` must not import from `server/` or `src/`.

### Frontend routes

| Path | Screen | Data |
| --- | --- | --- |
| `/` | search box (name) and barcode field | none |
| `/search?q=` | result list | `GET /api/search?q=` |
| `/product/:code` | scores, "why this score", alternatives, add to basket | `GET /api/product/:code`, then `GET /api/alternatives/:code` |
| `/basket` | items, weighted Green-Score, coverage, CO2 | localStorage only |
| `/about` | about the scores, sources, license | static |

React Query keys: `["product", code]`, `["search", q]`, `["alternatives", code]`. Defaults: `retry: false`, `refetchOnWindowFocus: false`, `staleTime` 5 min. Search runs only on form submit (navigating to `/search?q=`), never per keystroke.

## 4. Where the domain logic lives

All of it is pure TypeScript in `shared/domain/`, so Vitest tests it once and both sides use the same code.

| Logic | File | Runs in | Rules from |
| --- | --- | --- | --- |
| Read `environmental_score_*` then `ecoscore_*`, map raw OFF to the model | `server/off/map.ts` | server | docs/02, docs/04 |
| Grade and score normalising, display choice (Belgian first), thresholds, Nutri-Score grade with `nutrition_grades` fallback | `shared/domain/grade.ts` (done, tested) | both | docs/04, green-score-rules 1.2 to 1.6, nutrition-rules 1.2 |
| Category choice, tiers, filter, guardrail, sort, dedupe for alternatives | `shared/domain/alternatives.ts` | server | green-score-rules 3, nutrition-rules 4 |
| "Why this score" parts | `shared/domain/explanation.ts` | browser | green-score-rules 2 |
| Nutri-Score reason and notes | `shared/domain/nutri.ts` | browser | nutrition-rules 1.3, 1.4 |
| Basket weighted score, coverage, CO2, biggest impact, best swap | `shared/domain/basket.ts` | browser | green-score-rules 4, backlog GC-08, GC-09, GC-14 |

The field name fallback lives only in `server/off/map.ts` because it is the only code that sees raw OFF data. Use one helper there, for example `pick(p, "environmental_score_grade", "ecoscore_grade")`.

## 5. Internal API contracts

Types: `shared/contracts.ts` (bodies, error codes, limits) and `shared/model.ts` (product shapes). Those files are the contract; this section explains them.

### General rules

* Only `GET` (and `HEAD`). Anything else: `405 method_not_allowed` with `Allow: GET, HEAD`.
* JSON in UTF 8 with `Content-Type: application/json`. Success bodies carry `meta: { fetchedAt, stale }`.
* Validation happens in `server/router.ts` before any route code runs. The client validates the same way (`shared/validation.ts`) for instant feedback, but the server is the gate.
* The server builds every upstream URL itself (`server/off/endpoints.ts`). No URL, path or OFF parameter is ever taken from the client.

### `GET /api/product/:code`

| | |
| --- | --- |
| Validation | `code` matches `^\d{8,14}$` after the client strips spaces; otherwise `400 invalid_input`. The server does not pad or normalise (doc 02). |
| 200 | `ProductResponse` = `{ product: Product, meta }`. `product.code` is the code OFF returned, which may differ from the typed one (OFF pads codes). |
| 404 | `not_found` when OFF answers 404 / `result.id = "product_not_found"`. Cached 3 h. |
| Other | `429 rate_limited`, `503 upstream_unavailable`, `500 internal_error` |
| OFF calls | 1 product read when not cached |

### `GET /api/search?q=`

| | |
| --- | --- |
| Validation | `q` trimmed, inner whitespace collapsed, 2 to 100 characters; otherwise `400 invalid_input`. Cache key uses the lowercased query. |
| 200 | `SearchResponse` = `{ query, total, items: ProductSummary[], meta }`, at most 20 items in OFF popularity order. Zero items is a normal 200. |
| Other | `429`, `503`, `500` |
| OFF calls | 1 legacy search when not cached |

### `GET /api/alternatives/:code`

| | |
| --- | --- |
| Validation | as product |
| 200 | `AlternativesResponse` = `{ code, status, category, basis: "world", originalScore, items: Alternative[], meta }`, 0 to 5 items, best first. `status` is `ok`, `few`, `none_better`, `no_category` or `no_score` so the UI can pick the right intent. Empty is a 200, not an error. |
| 404 | the original product is not found |
| Other | `429`, `503`, `500` |
| OFF calls | product read (usually cached because the product page loaded first), up to 3 v2 searches, up to 1 taxonomy read (cached 7 days) |

Algorithm (Felix, rules in green-score-rules 3 and nutrition-rules 4): if the original has no world score, answer `no_score` with no search. `pickCategory` gives the tier 1 category (`no_category` if none). Tier 1: category + Belgium. Tier 2 (only if fewer than 3 qualify): category worldwide. Tier 3 (only if still fewer than 3): parent category from the taxonomy endpoint + Belgium. Candidates accumulate over tiers; `rankAlternatives` filters (gain at least `MIN_GAIN_POINTS` = 5, not the same code or name and brand, Nutri-Score guardrail), sorts (tier, score, Nutri-Score, code), dedupes and takes 5. Compare like with like: the original's world `green.score` against the candidates' `ecoscore_score`; `originalScore` carries that world number for the UI. If the throttle or the 15 s deadline runs out between tiers, return what has been accumulated (status `few` or `none_better`) instead of an error; only fail with `429` or `503` when tier 1 itself fails.

### Error model

```json
{ "error": "rate_limited", "message": "Open Food Facts budget used up", "retryAfter": 20 }
```

| `error` | HTTP | When | UI state (Lucas and Wren design it) |
| --- | --- | --- | --- |
| `invalid_input` | 400 | bad barcode, query too short or long | inline field error |
| `not_found` | 404 | product unknown to OFF, unknown route | friendly "not found", link to add it on OFF |
| `method_not_allowed` | 405 | not GET | none (developer error) |
| `rate_limited` | 429 | our throttle is full, or OFF kept sending 429 | "busy, try again in N seconds" (`retryAfter`, also `Retry-After` header) |
| `upstream_unavailable` | 503 | OFF 5xx, HTML 503 "login required", non JSON, timeout, network error | "Open Food Facts is unavailable" or "search temporarily unavailable" |
| `internal_error` | 500 | our bug | generic error |

Client only codes in `src/lib/api.ts`: `network_error` (offline) and `invalid_response` (non JSON from our own API). `message` is for developers and logs; the UI shows copy keyed by `error`.

## 6. Internal product model

Full TypeScript: `shared/model.ts`. Based on docs/07 section 4 with these additions: `green.display` (what the UI shows, Belgian first, with `basis`), `origins`, `nutrientLevels`, `ingredientsAnalysis`, `dataFlags` (to explain missing scores), `status` on both scores, `countryGrade`, `bonusLabels`, `threatenedIngredient`. Unknown values are `null` or `[]`, never `undefined`. Nutri `status: "known"` is what nutrition-rules calls `graded`. Allergens, NOVA and ingredient analysis are in the model but not shown in the first draft (nutrition-rules 5.1).

Mapping for Felix (`server/off/map.ts`). Every source field is in docs/02, docs/04 or docs/07.

| Model | Source (v3.6 product read; fallback name) | Notes |
| --- | --- | --- |
| `code` | top level `code` | fall back to the requested code |
| `name`, `brand` | `product_name`, `brands` | `brand` = first comma separated entry, trimmed |
| `quantityText`, `quantityGrams` | `quantity`, `product_quantity` | `product_quantity` is a string; keep finite numbers above 0, else null |
| `image` | `image_front_small_url` | |
| `categories`, `labels`, `origins` | `categories_tags`, `labels_tags`, `origins_tags` | |
| `green.grade` | `environmental_score_grade` ?? `ecoscore_grade` | world grade, `normaliseGreenGrade` |
| `green.score` | `environmental_score_score` ?? `ecoscore_score` | world score, `normaliseScore` (numeric strings allowed) |
| `green.countryScore`, `green.countryGrade` | `environmental_score_data.scores.be`, `.grades.be` (?? `ecoscore_data.*`) | drop all other country keys |
| `green.display` | `displayGreen({ beGrade, beScore, worldGrade, worldScore })` | `status` is `known` only when `display.grade` is not null |
| `green.baseline` | `environmental_score_data.agribalyse`: `score`, `name_en`, `co2_total`, `co2_agriculture`, `co2_processing`, `co2_packaging`, `co2_transportation`, `co2_distribution`, `co2_consumption` | null when `agribalyse` is absent; stage values may be missing (Bio-Time sample has only `co2_total`) |
| `green.adjustments.labels` | `adjustments.production_system.value` | |
| `green.adjustments.origins` | `adjustments.origins_of_ingredients.values.be` ?? `.value` | |
| `green.adjustments.packaging` | `adjustments.packaging.value` | `value` is the malus; `score` is not used here (doc 04) |
| `green.adjustments.threatenedSpecies` | `adjustments.threatened_species.value` | `{}` means no malus data: null |
| `green.bonusLabels`, `green.threatenedIngredient` | `production_system.labels`, `threatened_species.ingredient` | |
| `green.warnings` | `.warning` of each adjustment | e.g. `origins_are_100_percent_unknown`, `ingredients_missing` |
| `green.missing`, `green.estimated` | keys of `environmental_score_data.missing` equal to 1; estimated = `missing_data_warning === 1` or `misc_tags` has `en:environmental-score-missing-data-warning` or `missing` is not empty | green-score-rules 1.5 |
| `nutri` | `nutriscore_grade` (fallback `nutrition_grades`), `nutriscore_score` | `normaliseNutriGrade(grade, fallback)` |
| `nova` | `nova_group` | 1 to 4 else null |
| `nutrientLevels` | `nutrient_levels` | keep `low`, `moderate`, `high` values only |
| `allergens`, `ingredientsAnalysis` | `allergens_tags`, `ingredients_analysis_tags` | |
| `packaging` | `packagings[].material`, `packagings[].shape` | v3.6 sends `{ "id": "en:glass" }` objects, the adjustments block sends plain strings: accept both |
| `dataFlags` | `states_tags` ending in `-to-be-completed` or `-completed`, `misc_tags` starting with `en:environmental-score-`, `en:ecoscore-`, `en:nutriscore-` or `en:nutrition-` | for the reasons and notes in green-score-rules 1.5 and 1.7 and nutrition-rules 1.3 and 1.4 |
| `offUrl` | built: `https://world.openfoodfacts.org/product/{code}` | attribution |

`ProductSummary` (search and alternatives) maps the same way from `ecoscore_grade` ?? `environmental_score_grade`, `ecoscore_score` ?? `environmental_score_score` (world only), `nutriscore_grade` (fallback `nutrition_grades`), `labels_tags`, `quantity`, `product_quantity`, `image_front_small_url`.

Reading rules: ignore unknown fields, never crash on a missing or wrongly typed field (wrong type becomes null), never pass raw OFF objects through.

## 7. Caching, throttling and retries (ADR 002)

### Cache layers and TTLs

| Data | Memory key | Memory TTL (docs/07 s5) | CDN (`Netlify-CDN-Cache-Control`) | Browser |
| --- | --- | --- | --- | --- |
| Product | `product:{code}` | 24 h | `public, durable, s-maxage=86400, stale-while-revalidate=86400` | `max-age=300` |
| Not found | `product:{code}` = null | 3 h | `public, durable, s-maxage=10800` | `max-age=300` |
| Search | `search:{lowercased q}` | 24 h | as product | `max-age=300` |
| Alternatives candidates | `alt:{category}:{be or world}` | 24 h | response cached per code as product | `max-age=300` |
| Taxonomy parents | `tax:{category}` | 7 days | (internal only) | |
| Served stale after an OFF failure | | | `public, s-maxage=60` | `max-age=60` |
| Errors (400, 429, 5xx) | not cached | | `no-store` | `no-store` |

The policies are implemented in `server/http.ts`. The alternatives memory cache stores the ranked candidate list per category, so different products in the same category share one search.

Memory cache (`server/off/cache.ts`): a `Map` with `expiresAt`, bounded to about 500 entries (drop oldest). Expired entries are kept up to 7 days for **stale on error**: when OFF fails, serve the old entry with `meta.stale = true`. A warm instance keeps its cache between invocations; a cold start starts empty, which is why the CDN layer matters most.

### Throttle (`server/off/throttle.ts`)

Token buckets per function instance, from docs/07 section 5: **12 product reads and 8 searches per minute**. If no token is free, wait at most 2 s for one; otherwise answer `429 rate_limited` with `retryAfter` = seconds until the next token. Limitation: several warm instances each have their own buckets, so this is best effort; the CDN cache keeps real traffic far below the limits. Abuse protection per visitor IP (`rateLimit` in the function `Config`, present in `@netlify/functions` 7 types) is for Sam and Nina to evaluate.

### OFF client (`server/off/client.ts`)

One `offFetch` for all calls (contract in the building-resilient-api-clients skill):

1. `User-Agent` from `getConfig().userAgent` on **every** call; `Accept: application/json`.
2. Timeout 5 s per attempt (`AbortController`); overall deadline 15 s per incoming request (the synchronous function limit is 30 s per `SYNCHRONOUS_FUNCTION_TIMEOUT` in `@netlify/functions` 7.0.0).
3. Check `content-type` contains `application/json` **before** parsing. HTML (the 503 "login required" page): `upstream_unavailable`, no retry.
4. Product 404: `not_found`, no retry, cache null for 3 h.
5. 429, 5xx with JSON, network error, timeout: retry after 2 s, then 4 s, plus 0 to 500 ms jitter, at most 3 attempts. Honour `Retry-After` when present. Stop early if the next wait would pass the deadline. Final result: `rate_limited` (OFF 429, with `retryAfter`) or `upstream_unavailable`.
6. Other 4xx: no retry, `upstream_unavailable`, log it (it means our request is wrong).
7. Logging: one line per OFF call with kind (`product` or `search`), HTTP status, duration and cache result. Never log query text, IPs or full URLs with user input.

`OFF_MODE=fixtures` makes `offFetch` answer from `docs/samples/*.json` (import them statically so esbuild bundles them) for offline demos.

## 8. Open Food Facts calls (exact)

Defined once in `server/off/endpoints.ts`. All endpoints, parameters and fields come from docs/02, docs/03 and docs/07; nothing else may be added without a doc reference.

| Use | Request | Field names returned |
| --- | --- | --- |
| Product | `GET https://world.openfoodfacts.org/api/v3.6/product/{code}.json?fields={PRODUCT_FIELDS}&cc=be&lc=en` | `environmental_score_*` |
| Name search | `GET https://world.openfoodfacts.org/cgi/search.pl?search_terms={q}&search_simple=1&action=process&json=1&page_size=20&fields={SEARCH_FIELDS}` | `ecoscore_*` |
| Alternatives | `GET https://world.openfoodfacts.org/api/v2/search?categories_tags={cat}&countries_tags=en:belgium&page_size=50&fields={ALTERNATIVES_FIELDS}` (country filter dropped in tier 2) | `ecoscore_*` |
| Parent category (tier 3) | `GET https://world.openfoodfacts.org/api/v2/taxonomy?tagtype=categories&tags={cat}&fields=name,parents,children&lc=en` | `parents` list |

`PRODUCT_FIELDS`: `code, product_name, brands, quantity, product_quantity, image_front_small_url, categories_tags, labels_tags, origins_tags, packagings, packaging_tags, environmental_score_grade, environmental_score_score, environmental_score_data.status, environmental_score_data.adjustments, environmental_score_data.agribalyse, environmental_score_data.missing, environmental_score_data.missing_data_warning, environmental_score_data.grades, environmental_score_data.scores, nutriscore_grade, nutrition_grades, nutriscore_score, nutrient_levels, nova_group, allergens_tags, ingredients_analysis_tags, states_tags, misc_tags`.

`SEARCH_FIELDS` and `ALTERNATIVES_FIELDS`: `code, product_name, brands, quantity, product_quantity, ecoscore_grade, ecoscore_score, nutriscore_grade, nutrition_grades, image_front_small_url, labels_tags`.

Rules: no `|` OR filters, no `ecoscore_tags` filters, no `sort_by` (we sort in code), category values must match `^en:[a-z0-9-]+$` and come from the product's own data, the query goes through `URLSearchParams`. The taxonomy endpoint has no documented rate limit class in docs/06; treat it like a search for throttling (it uses the search bucket). Not used in the first draft: `/api/v2/search?code=a,b,c` batch read (ADR 003), the bundled `categories.json` taxonomy, knowledge panels, Search-a-licious.

## 9. Local development and tests

No Netlify account is needed for anything below.

```
npm install
```

```
npm run dev
```

Starts Vite on http://localhost:5173. `dev/api-dev-plugin.ts` sends every `/api/*` request to `server/router.ts`, the same code the function runs. OFF calls then go from your own machine and IP. `OFF_*` values in a local `.env` (copy `.env.example`) are picked up; set `OFF_MODE=fixtures` to work offline.

```
npm run dev:netlify
```

Optional parity check with the real Netlify runtime and `netlify.toml` (`npx netlify-cli dev`, downloaded on first use). Nina confirms it runs unlinked without login.

```
npm test
```

Vitest: `node` project for `shared/`, `server/`, `tests/integration/`; `dom` project for `src/`. MSW runs for every test with `onUnhandledFrame: "error"`, so a test can never reach the real OFF API. OFF fakes import `docs/samples/*.json` directly (never copy fixtures). Integration tests call `handleApiRequest(new Request(...))` directly; no server needed.

```
npm run typecheck
```

```
npm run build
```

Runs typecheck, then `vite build` into `dist/`. Netlify bundles the function itself.

```
npm run e2e
```

Playwright with axe; run `npx playwright install chromium` once. `E2E_BASE_URL=<deploy preview URL>` tests a deploy preview instead of the local dev server.

## 10. Netlify configuration outline (Nina finalises)

`netlify.toml` (already in the repo as an outline):

* `[build] command = "npm run build"`, `publish = "dist"`, `NODE_VERSION = "22"`.
* `[functions] directory = "netlify/functions"`, `node_bundler = "esbuild"`. Only `api.ts` lives there; shared server code lives in `server/` so Netlify never mistakes a helper folder for a function.
* Routing: `config.path = "/api/*"` in `api.ts`, so no `/api/*` redirect is needed. If Nina finds the SPA rule shadows it, add the classic redirect `/api/*` to `/.netlify/functions/api/:splat` above the SPA rule; `server/router.ts` accepts both path forms.
* SPA fallback `/*` to `/index.html` with status 200.
* Security headers (CSP owned by Sam) and immutable caching for `/assets/*`.
* Environment variables: `OFF_USER_AGENT` (set a real contact before launch), optional `OFF_MODE`. Nothing secret.
* The user deploys manually; we never connect to their Netlify account.

## 11. Configuration and logging

| Variable | Default | Used by |
| --- | --- | --- |
| `OFF_USER_AGENT` | `GreenCart/0.1.0 (proof of concept)` | every OFF call |
| `OFF_MODE` | `live` | `fixtures` serves `docs/samples` |

Read through `getConfig()` in `server/config.ts`. Frontend has no environment variables. Logs: `console.info` and `console.error` only, one line per event, no personal data, no request dumps.

## 12. Not verified here

* docs.netlify.com was not reachable from this session. Function config (`path`, `method`, `rateLimit`) and the 30 s timeout were checked against the installed `@netlify/functions` 7.0.0 types and constants. The `Netlify-CDN-Cache-Control` header, the `durable` directive, whether `config.path` wins over the SPA rewrite, and `netlify dev` without login are **to verify by Nina**.
* Whether `environmental_score_score` from a `cc=be` product read already equals `scores.be` is not stated in docs 01 to 08. We keep both: the UI shows `display` (Belgian first, green-score-rules 1.4) and alternatives compare world scores (3.4).
* Whether dotted fields such as `ecoscore_data.scores.be` work on v2 search (green-score-rules open point 4): Felix may test it live once; until then alternatives use the world basis.
