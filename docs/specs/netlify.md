# GreenCart on Netlify: setup, verification and smoke test

Owner: Nina (netlify-expert). Status: first draft, 15 December 2026.
Related: `netlify.toml`, `netlify/functions/api.ts` (`config` export), `dev/api-dev-plugin.ts`, `.nvmrc`, `server/http.ts` (cache headers), [architecture](architecture.md) sections 7, 9 and 10, [ADR 002](adr/002-off-proxy-and-caching.md).

The user creates the site by hand in the Netlify UI. No agent logs in, links, creates or deploys anything in a Netlify account.

## 1. Create the site (Netlify UI)

1. Netlify UI: **Add new project**, then **Import an existing project**, then **GitHub**.
2. Allow the Netlify GitHub app to see the repository `jillvandebeek/Final-Project` and pick it.
3. Fill in the settings from section 2. Most fields are prefilled from `netlify.toml`; check that they match.
4. Add the environment variables from section 3 (they can also be added later; then trigger a new deploy).
5. Click **Deploy**. The first deploy of branch `main` becomes the production site at `https://<site-name>.netlify.app`.

Recommended order (CLAUDE.md rule 5, "preview first"): before the first merge to `main`, open a pull request; Netlify builds a **deploy preview** for it. Run the smoke test (section 6) on the preview URL, and merge to `main` only after the orchestrator and the user agree.

## 2. Build settings to enter

| Field in the UI | Value |
| --- | --- |
| Branch to deploy | `main` |
| Base directory | leave empty (repository root) |
| Package directory | leave empty |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Functions directory | `netlify/functions` |
| Node version | 22 (set by `NODE_VERSION = "22"` in `netlify.toml` and by `.nvmrc`; nothing to enter) |

`netlify.toml` wins over values typed in the UI for build command, publish directory and functions directory, so a typo in the UI cannot break the build. Under **Site configuration, Build and deploy, Deploy previews**, keep "Any pull request against your production branch" switched on.

What the build does: `npm run build` runs the TypeScript check and `vite build` into `dist/`. Netlify then bundles `netlify/functions/api.ts` with esbuild into one function called `api`, including `server/`, `shared/` and the `docs/samples/*.json` fixtures it imports.

## 3. Environment variables

Set them in the UI under **Site configuration, Environment variables**, scope "Functions" (or "All scopes"), same value for all deploy contexts. Do not put them in `netlify.toml`: values there are build time only and the function reads them at run time.

| Key | Value | Needed |
| --- | --- | --- |
| `OFF_USER_AGENT` | `GreenCart/0.1 (https://github.com/jillvandebeek/Final-Project)` or the same with the site URL, for example `GreenCart/0.1 (https://<site-name>.netlify.app)` | Strongly recommended. Open Food Facts asks for a custom User-Agent with a contact on every call (docs/01, docs/06). Without it the code falls back to `GreenCart/0.1.0 (proof of concept)`, which has no contact. |
| `OFF_MODE` | `fixtures` | Optional. Only for an offline demo: the function answers from `docs/samples` and never calls Open Food Facts. Leave it unset (or `live`) for the real site. |

Nothing secret is needed. Never add tokens to the repository. `.env` is ignored by git; `.env.example` lists the same two keys for local work.

## 4. What `netlify.toml` does

| Area | Setting | Why |
| --- | --- | --- |
| Build | `command = "npm run build"`, `publish = "dist"`, `NODE_VERSION = "22"` | Vite output; Node 22 matches `engines >=22.12.0` and `@netlify/functions` 7 |
| Functions | `directory = "netlify/functions"`, `node_bundler = "esbuild"` | Only `api.ts` lives there; helpers live in `server/` so they are never mistaken for functions |
| API routing | none in `netlify.toml`; `config.path = "/api/*"` in `api.ts` | A function with a path is served before redirect rules (checked locally, section 5) |
| SPA routes | `/search`, `/product/*`, `/basket`, `/about` rewrite to `/index.html` with 200 | Deep links and reloads work |
| Other paths | `/*` to `/index.html` with **404** | The app shows its own not found screen with a real 404 status; a missing old `/assets/*.js` after a new deploy is a 404, not HTML with 200 |
| Static files | rules are not forced | Files that exist in `dist/` always win over the rewrites |
| Headers on `/*` | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera self only, no microphone, geolocation, payment, usb), `X-Frame-Options: DENY`, **CSP draft** | Baseline. The CSP is a draft for Sam (security-engineer) to finalise; it allows images from `images.openfoodfacts.org` and `static.openfoodfacts.org` and `'unsafe-inline'` styles for Motion |
| `/assets/*` | `Cache-Control: public, max-age=31536000, immutable` | File names carry a content hash |
| `/index.html` | `Cache-Control: public, max-age=0, must-revalidate` | A new deploy is picked up at once |
| `[dev]` | `npm run dev` on 5173 behind port 8888 | Local parity check with the Netlify CLI |

Function config (`netlify/functions/api.ts`): only `path: "/api/*"`. No `method` filter: the `Config` type has no `HEAD`, and a filtered request would fall through to the SPA 404 rule and return HTML. The router answers `GET` and `HEAD` and returns a JSON `405` for anything else. Timeout and memory stay at the defaults. `rateLimit` exists in the types but is not enabled (see section 8).

API caching is set by the function itself in `server/http.ts`: browser `Cache-Control: public, max-age=300`; Netlify CDN `Netlify-CDN-Cache-Control: public, durable, s-maxage=86400, stale-while-revalidate=86400` for products, searches and alternatives, `s-maxage=10800` for not found, `no-store` for errors. That CDN layer is what keeps all users together under the Open Food Facts limits of 15 product reads and 10 searches per minute (docs/06).

## 5. Verification record

docs.netlify.com was not reachable from this sandbox. What was checked, and how:

| Point | Result | Source |
| --- | --- | --- |
| `npm run build` | **verified**: passes, writes `dist/index.html` and `dist/assets/*` | local run, 15 Dec 2026 |
| Function bundle | **verified**: `netlify build --offline` packages one function `api` (runtime `nodejs22.x`, route `/api/*`); `server/` and `shared/` are inlined into one file | Netlify CLI 27.29.0, no login, no link |
| `config.path` versus the SPA rules | **verified locally**: with `netlify serve --offline`, `/api/unknown` gives the function's JSON 404, `/api/product/abc` gives JSON 400, while `/product/123`, `/basket`, `/about`, `/search?q=x` give `index.html` with 200 and `/nope` and a missing `/assets/x.js` give `index.html` with 404. Confirm once on the deploy preview (smoke test). | Netlify CLI 27.29.0 |
| `POST` to `/api/*` | **verified locally**: JSON 405 from the router | same |
| Security headers on pages | **verified locally**: all five headers present on `/` and SPA routes | same |
| `Cache-Control` for `/assets/*` | **unverified**: the local CLI server sent `public, max-age=0` for assets, so check it on the deploy preview | smoke test step 4 |
| Header rules on function responses | **unverified for production**: locally the `/*` headers were added to API responses too; harmless either way | |
| `Netlify-CDN-Cache-Control` header name | **verified** in Netlify's own code: `@netlify/cache` 4.2.3 (installed with `@netlify/functions` 7.0.0) writes the header `netlify-cdn-cache-control` | `node_modules/@netlify/cache/dist/main.js` |
| `durable` directive | **verified** syntax: the same package adds `durable` to that header and documents it as "persist the response in the durable cache, shared across all CDN nodes" | `node_modules/@netlify/cache/dist/main.d.ts` |
| CDN cache and new deploys | **verified from type docs**: cached responses are revalidated on every new deploy unless `Netlify-Cache-ID` is used, so each deploy starts with a cold API cache | `@netlify/cache` `overrideDeployRevalidation` |
| CDN cache key includes the query string | **unverified**; smoke test step 6 shows whether two searches return different results | |
| Synchronous function timeout 30 s | **verified as the package constant** `SYNCHRONOUS_FUNCTION_TIMEOUT = 30` (background 900 s); our OFF client uses a 15 s deadline | `@netlify/functions` 7.0.0 `main.d.ts` |
| `rateLimit`, `memory`, `region` in `Config` | present in the 7.0.0 types; plan availability **unverified** | same |
| Functions run on Node 22 | **verified** in the local manifest (`nodejs22.x`); production assumed the same | |
| `netlify.toml` variables not visible to functions at run time | **unverified** (known Netlify behaviour); therefore `OFF_USER_AGENT` goes in the UI | |
| `netlify dev` without login | **works with workarounds**: `--offline` still tries to download the Edge Functions runtime, so add `--internal-disable-edge-functions`; in this sandbox `NODE_OPTIONS=--use-openssl-ca` also broke the function worker | see section 7 |

## 6. Post deploy smoke test

Run on the deploy preview first, then once on production. Replace `<site>` with the preview or production host.

1. `https://<site>/` loads, no console errors (open DevTools; CSP violations show there).
2. Reload directly on `https://<site>/product/3017620422003`, `https://<site>/basket`, `https://<site>/about`, `https://<site>/search?q=nutella`: each shows the app, not a Netlify 404 page.
3. `https://<site>/does-not-exist` shows the app's not found screen; DevTools Network shows status 404.
4. DevTools Network on `/`: a file under `/assets/` has `cache-control: public, max-age=31536000, immutable`; the document has `max-age=0, must-revalidate`; response headers include the CSP, `x-frame-options`, `referrer-policy`, `permissions-policy`.
5. `https://<site>/api/product/3017620422003` returns JSON with a `product` (Nutella). Headers show `netlify-cdn-cache-control`. Open it a second time: a `cache-status` header mentioning `netlify durable` or `netlify edge` with `hit` means the CDN served it.
6. `https://<site>/api/search?q=nutella` and `https://<site>/api/search?q=apple` return different JSON lists.
7. `https://<site>/api/product/abc` returns JSON `invalid_input` with 400; `https://<site>/api/unknown` returns JSON `not_found` with 404.
8. Product images and Green-Score / Nutri-Score badges show on a product page (if not, the CSP `img-src` needs a fix).
9. Netlify UI, **Logs, Functions, api**: one log line per Open Food Facts call, no query text, no IPs, no errors.

## 7. Local development

| Command | What it does | Account needed |
| --- | --- | --- |
| `npm run dev` | Vite on http://localhost:5173; `dev/api-dev-plugin.ts` sends `/api/*` to `server/router.ts` | no |
| `npm run build` | typecheck plus `vite build` | no |
| `npx --yes netlify-cli build --offline` | full Netlify build including function bundling into `.netlify/` (ignored by git) | no |
| `NETLIFY_TELEMETRY_DISABLED=1 npx --yes netlify-cli serve --offline --internal-disable-edge-functions` | serves the production build with the real redirects, headers and function on http://localhost:8888 | no |
| `npm run dev:netlify` | Netlify CLI dev around Vite. Add `-- --offline --internal-disable-edge-functions` if it hangs on the Edge Functions download | no |

Under the Netlify CLI the Vite plugin switches itself off (`NETLIFY_DEV=true`), so `/api/*` is served by the real function and a routing mistake cannot hide. Note: the CLI dev server proxies page requests to Vite, which answers 200 for every path, so status codes of SPA rules are only realistic with `netlify serve`. Never run `netlify login`, `netlify link`, `netlify init` or `netlify deploy` for this project; the user deploys from Git.

## 8. Free plan limits that matter

Source: Netlify billing pages for credit based plans, read through a web search on 15 December 2026 (docs.netlify.com itself was blocked). **Check the usage page in the Netlify UI for the plan that applies to the account.**

* Free plan (accounts created from September 2025): **300 credits per month**, hard cap: when they run out the project is **paused** until the next month.
* Each **production deploy costs 15 credits**, so at most about 20 production deploys per month. **Deploy previews and branch deploys are free.** This is one more reason to test on previews and merge to `main` in batches.
* Bandwidth 20 credits per GB; web requests 2 credits per 10,000; function compute 10 credits per GB hour. GreenCart is small (about 90 kB gzipped JS) and the CDN cache keeps function calls low.
* One concurrent build.
* Older accounts may still be on the legacy free plan (roughly 100 GB bandwidth and 300 build minutes per month; unverified).

## 9. Rollback

Netlify deploys are atomic and every deploy stays available.

1. Netlify UI, **Deploys**, pick the last good deploy, **Publish deploy**. Production switches at once, without a rebuild (no extra build cost).
2. Fix the problem on a branch, open a pull request, check the deploy preview, then merge.
3. Optional: **Stop auto publishing** on the Deploys page while a fix is prepared, so a new merge does not replace the rolled back version.

## 10. Open points

* Sam: finalise the CSP (and decide on HSTS, Cross-Origin headers, `rateLimit` per IP in the function config).
* Felix: unknown API routes currently get the not found cache policy (`s-maxage=10800`); consider `no-store` for unknown routes. Consider `Netlify-Vary: query=q` on search responses so extra query parameters cannot split the CDN cache.
* Everyone: confirm points marked unverified on the first deploy preview and update this page.
