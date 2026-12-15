---
name: building-netlify-functions
description: "Writes GreenCart's Netlify Functions in TypeScript as the Open Food Facts proxy: handler shape, routing, input validation, CDN cache headers, Netlify Blobs as a shared cache, local testing with netlify dev, and keeping the proxy closed to arbitrary URLs. Use when creating or reviewing any file in netlify/functions."
---
# Building Netlify Functions

Verify API details against the current Netlify docs; record the version you used.

## Handler shape (modern functions)

```ts
import type { Config, Context } from "@netlify/functions";

export default async (req: Request, context: Context) => {
  const code = context.params.code;            // from config.path
  if (!/^\d{8,14}$/.test(code ?? "")) {
    return Response.json({ error: "invalid_code" }, { status: 400 });
  }
  const result = await getProduct(code);         // uses _shared/off-client.ts
  if (!result.ok) return errorResponse(result.error);
  return Response.json(result.data, {
    headers: { "Netlify-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" },
  });
};

export const config: Config = { path: "/api/product/:code" };
```

## Rules

* Never accept a URL or OFF path from the client. Build the upstream URL in code from validated parameters (barcode digits, search text trimmed and length limited, category from an allow list pattern `^en:[a-z0-9-]+$`).
* Only `GET` (and `POST` for basket refresh with at most 30 codes).
* Shared helper `netlify/functions/_shared/off-client.ts` (see the building-resilient-api-clients skill).
* Shared cache: Netlify Blobs (`getStore("off-cache")`) with an expiry timestamp in the stored value; CDN cache headers on top.
* Return the internal model only, small JSON, correct status codes (400, 404, 429, 502, 503).
* Logs: no personal data, no full request dumps.
* Test locally with `netlify dev`; integration tests call the handler with MSW mocks.

---
Used by: Ada (solution-architect), Felix (off-data-engineer), Nina (netlify-expert), Sam (security-engineer).
