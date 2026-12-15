---
name: designing-serverless-architecture
description: "Designs the GreenCart structure on Netlify: Vite React TypeScript frontend, Netlify Functions as the Open Food Facts proxy, internal API contracts, the normalised product model, caching layers, error model and project layout, recorded as ADRs. Use before building, when a feature needs a new endpoint or contract, or when reviewing structure."
---
# Designing the serverless architecture

## Default shape (doc 07 section 2, adapted to Netlify)

```
Browser (Vite + React + TS)  ->  /api/* (Netlify Functions, TypeScript)  ->  world.openfoodfacts.org
         basket in localStorage       User-Agent, cache, throttle, retry, reshape
```

## Internal API contracts (proposal to confirm in an ADR)

| Route | Calls | Returns |
| --- | --- | --- |
| `GET /api/product/:code` | v3.6 product | `Product` or 404 `{error: "not_found"}` |
| `GET /api/search?q=` | legacy search | `ProductSummary[]` |
| `GET /api/alternatives/:code` | product (cached) plus v2 search | `Alternative[]` |
| `POST /api/basket/refresh` body `{codes: string[]}` | v2 search `code=a,b,c` | `ProductSummary[]` |

Error model: `{error: "not_found" | "invalid_code" | "rate_limited" | "upstream_unavailable", retryAfter?: number}` with matching HTTP status.

`Product` follows the internal model in doc 07 section 4 (`green.grade`, `green.score`, `green.baseline`, `green.adjustments`, `green.warnings`, `green.estimated`, `nutri`, `allergens`, `packaging`, `offUrl`). The frontend never sees OFF field names.

## Layout

```
src/            React app (components, features, lib, styles)
src/lib/model/  shared types and pure scoring functions (basket, grade)
netlify/functions/  product.ts, search.ts, alternatives.ts, basket-refresh.ts, _shared/off-client.ts
tests/          unit, integration (MSW), e2e (Playwright)
```

## Caching layers

Browser memory and localStorage, CDN headers on function responses, Netlify Blobs for shared server cache. TTLs from doc 07 section 5.

## ADRs

Write `docs/specs/adr/NNN-title.md`:

```
# NNN Title
Status: proposed | accepted | superseded by NNN
Context: ...
Decision: ...
Consequences: ...
Alternatives considered: ...
```

Simple beats clever: no database, no auth, no state library unless a need is shown.

---
Used by: Ada (solution-architect), Nina (netlify-expert).
