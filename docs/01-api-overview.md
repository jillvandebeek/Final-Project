# 1. Open Food Facts API overview

Source: https://openfoodfacts.github.io/openfoodfacts-server/api/ (read in full on 15 December 2026), plus the OpenAPI files and live tests (see [08-live-test-log.md](08-live-test-log.md)).

## What Open Food Facts is

Open Food Facts (OFF) is a free, crowdsourced database of food products, run by a French non profit. Anyone can read the data and anyone can add to it. Every product is keyed by its **barcode**. The backend software is called **Product Opener**.

Important for GreenCart: the data is entered by volunteers, so it is often **incomplete** (missing categories, packaging, origins, nutrition). The docs say clearly that there is no guarantee of accuracy. GreenCart must handle missing data gracefully (see the data gap section in [04-green-score.md](04-green-score.md)).

## API versions

| Version | Status (Dec 2026) | What it means for us |
| --- | --- | --- |
| **v3** (latest sub version **v3.6**) | Current, recommended for new integrations | Use it for **product reads**. Field names are the new ones (`environmental_score_*`). |
| **v2** | Deprecated, still supported | Still the **only** version with structured search (`/api/v2/search`). Returns old field names (`ecoscore_*`). |
| v1 / v0 | Legacy | Do not use. |

v3 has **no search endpoint** (`/api/v3/search` is "not yet implemented"). So GreenCart has to mix versions: **v3.6 for product details, v2 for search**.

You can ask for a specific sub version in the URL: `/api/v3.6/product/...`. Plain `/api/v3/...` behaves like v3.0, which still returns the old `ecoscore_*` names (verified live). **Always use `/api/v3.6/`** (or newer) so the field names match the current docs.

### Feature availability (from the docs)

| Feature | v2 | v3 |
| --- | --- | --- |
| Read product | yes | yes |
| Write product | yes | yes |
| Structured search | yes, `/api/v2/search` | no |
| Full text search | only legacy `/cgi/search.pl` | no (future: Search-a-licious) |
| Attribute groups | yes | yes, `/api/v3/attribute_groups` |
| Taxonomy suggestions | yes | yes, `/api/v3/taxonomy_suggestions` |
| `tags_sources` field | no | yes (v3.6) |

## Servers (deployments)

| Environment | Base URL | Notes |
| --- | --- | --- |
| Production | `https://world.openfoodfacts.org` | Real data. Use this for reading in GreenCart. |
| Staging | `https://world.openfoodfacts.net` | Test data. Needs HTTP basic auth `off` / `off`. The docs ask you to send **write** tests here. Read only apps like GreenCart can read from production. |

Country and language subdomains also exist (`be.openfoodfacts.org`, `fr.openfoodfacts.org`, `us.openfoodfacts.org`). A subdomain sets the default country (`cc`) and language (`lc`). The docs now recommend passing `cc` and `lc` as **query parameters** instead, especially for bilingual countries such as **Belgium**. Example: `?cc=be&lc=nl`.

Sister databases use the same API on other domains: Open Beauty Facts, Open Pet Food Facts, Open Products Facts. GreenCart only needs the food one.

## Authentication

* **Reading needs no account and no API key.** It only needs a custom `User-Agent` header (see below).
* Writing (editing products, uploading photos) needs an OFF account. GreenCart does not write in its first version, so this does not apply. If we ever add "help complete this product", the docs prefer a session cookie from the login API (`POST /cgi/session.pl`), or `user_id` and `password` as POST parameters, plus `app_name`, `app_version` and a salted `app_uuid` per user.
* OFF is moving to Keycloak (OAuth 2.0 bearer tokens) in the future.

### User-Agent (required)

The docs ask every app to identify itself with:

```
User-Agent: AppName/Version (ContactEmail)
```

For GreenCart, something like `GreenCart/1.0 (your-contact-email)`. Without it you risk being treated as a bot and blocked.

**Browser caveat:** browsers do not let JavaScript set the `User-Agent` header. The server's CORS settings explicitly allow an `X-User-Agent` header (seen in the live response header `access-control-allow-headers: ... User-Agent, X-User-Agent ...`), which suggests it is the intended alternative for browser apps. The docs do not say this in so many words, though. Two options:

* send `X-User-Agent: GreenCart/1.0 (contact)` from the browser, or
* route calls through our own small backend that sets the real `User-Agent` and caches results (recommended, see [07-greencart-build-plan.md](07-greencart-build-plan.md)).

## CORS

Live responses include `access-control-allow-origin: *`, so the API can be called straight from a browser.

## Before you start (asked by the docs)

1. Read the terms of use: https://world.openfoodfacts.org/terms-of-use
2. Fill in the short API usage form (link on the docs index page) to tell OFF how you will use the API.
3. Respect the licenses (ODbL for the database, CC BY-SA for images) and give attribution. See [06-rate-limits-polite-use-and-license.md](06-rate-limits-polite-use-and-license.md).

## SDKs

Official open source SDKs exist for JavaScript (`openfoodfacts-js`), Python (`openfoodfacts` on PyPI), Dart/Flutter, Kotlin, Swift, Java, PHP, Ruby, Go, Rust, C#, Elixir, React Native and R. They are optional; the REST API is simple enough to call with `fetch`. If GreenCart uses JavaScript, check whether `openfoodfacts-js` already supports `/api/v3.6` before relying on it.

## Getting help

* FAQ: https://world.openfoodfacts.org/faq#api-data-reuse
* Slack: https://slack.openfoodfacts.org (channel `#api`)
* Data and legal questions: reuse@openfoodfacts.org
* Bugs: GitHub issues on `openfoodfacts/openfoodfacts-server`

## API schema changes to know about

From the official change log (`official-docs/ref-api-and-product-schema-change-log.md`):

| Date | API version | Change |
| --- | --- | --- |
| 2024-12 | 3.1 | **Eco-Score renamed Green-Score** for legal reasons. Fields `ecoscore_*` became `environmental_score_*`. |
| 2025-03 | 3.2 | `brands` became a taxonomy field. `schema_version` added. |
| 2025-06 | 3.3 | New image structure and upload endpoint. |
| 2025-06 | 3.4 | Attributes with parameters (for example "unwanted ingredients"). |
| 2025 | 3.5 | New nutrition facts structure (still under development). |
| 2026-05 | 3.6 | New tags schema: `*_hierarchy` and `*_lc` fields removed, new `tags_sources` field. |

Rules from the change log that matter for our code:

* New fields can appear at any time. **Our code must ignore unknown fields** and not crash.
* Only rely on **documented** fields. Undocumented ones can change without notice.
* The server converts the response to match the API version you ask for. That is why v2 still shows `ecoscore_grade`.
