# 002 Open Food Facts proxy, routing and caching

Status: accepted (15 December 2026, Ada)

Context: OFF allows 15 product reads and 10 searches per minute per IP (docs/06). Through a backend these limits are shared by all users. Browsers cannot set `User-Agent`. OFF field names differ between v3.6 and v2. Some searches return an HTML 503 page. Netlify runs each function as separate, short lived instances.

Decision:
* **One function**, `netlify/functions/api.ts` with `config.path = "/api/*"`, delegating to `server/router.ts`. All server code lives in `server/`, outside the functions directory. One function means one shared memory cache and one throttle per warm instance for all routes (the alternatives route reuses the product read cache), one cold start, and one entry point for the Vite dev plugin and tests.
* **The frontend never sees raw OFF data.** `server/off/map.ts` maps responses to `shared/model.ts`; `tsconfig.app.json` cannot reach `server/`.
* **Caching in three layers:** browser (React Query 5 min, `max-age=300`), Netlify CDN (`Netlify-CDN-Cache-Control` with `durable`, 24 h for found data, 3 h for not found), function memory with docs/07 TTLs and stale on error. **No Netlify Blobs in the first draft.**
* **Throttle** 12 product reads and 8 searches per minute per instance, short wait then `429 rate_limited` with `retryAfter`. **Retry** 2 s then 4 s plus jitter, at most 3 attempts, inside a 15 s deadline (function limit 30 s). HTML or non JSON responses are never retried.
* Error model `{ error, message, retryAfter? }` with codes `invalid_input` 400, `not_found` 404, `method_not_allowed` 405, `rate_limited` 429, `upstream_unavailable` 503, `internal_error` 500.

Consequences: CDN caching does most of the work and costs nothing extra. Memory cache and throttle are per instance, so they are best effort; acceptable for a PoC with low traffic. Cold starts lose the memory cache. If OFF limits are hit in practice, add Netlify Blobs behind the same cache interface (`get`, `set` with expiry) without changing routes. CDN header names and the `durable` directive must be verified by the netlify expert because Netlify docs were not reachable when this was written.

Alternatives considered: one function per route (cleaner file per route, but separate caches and throttles that can together exceed the OFF limits); calling OFF from the browser with `X-User-Agent` (no shared cache, OFF field names leak into the UI, per user limits only); Netlify Blobs from day one (another dependency and it needs the Netlify runtime for local work; not needed until we see cache misses hurting).
