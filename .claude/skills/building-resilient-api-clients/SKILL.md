---
name: building-resilient-api-clients
description: "Builds the server side Open Food Facts client for GreenCart in TypeScript: one offFetch helper with User-Agent, fields, content type check, timeouts, retry with exponential backoff and jitter, token bucket throttling, caching with TTLs, response validation and mapping to the internal model. Use when writing or reviewing code that calls Open Food Facts."
---
# Building resilient API clients

## offFetch contract

```ts
type OffResult<T> =
  | { ok: true; data: T; fromCache: boolean }
  | { ok: false; error: "not_found" | "rate_limited" | "upstream_unavailable" | "invalid_response" };

async function offFetch<T>(url: string, opts: { kind: "product" | "search"; cacheKey: string; ttlSeconds: number }): Promise<OffResult<T>>
```

## Steps inside

1. Cache lookup by key (doc 07 section 5: product 24 h, not found 3 h, search 24 h, alternatives 24 h, taxonomy 7 days).
2. Throttle: token bucket of 12 product reads and 8 searches per minute, queue the rest.
3. Request with `User-Agent: GreenCart/<version> (<project contact>)`, `fields=` always, a timeout (for example 8 s via `AbortController`).
4. Response handling:
   * 404 on product: `not_found` (cache null).
   * `content-type` not JSON (HTML 503 "login required"): `upstream_unavailable`, no retry.
   * 429 or 5xx JSON, network error, timeout: retry after 2 s, 4 s, 8 s plus random jitter, at most 3 tries; honour `Retry-After` if present.
   * Other 4xx: no retry.
5. Validate the shape (a small zod or hand written guard); unknown or missing fields become null, never crash.
6. Map to the internal model; read `environmental_score_*` then `ecoscore_*`; keep only `scores.be` and `grades.be`.
7. Store in cache; serve stale cache when upstream fails.

## Tests (with MSW and `docs/samples/`)

Found, not found, HTML 503, 429 then success, timeout, v2 names only, missing quantity, unknown grade.

---
Used by: Ada (solution-architect), Felix (off-data-engineer), Sam (security-engineer), Pablo (performance-specialist).
