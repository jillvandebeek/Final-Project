/**
 * Response helpers (owner: Felix; header policy agreed with Nina). Contract: shared/contracts.ts.
 * Cache values: docs/specs/architecture.md section 7 and ADR 002.
 */
import { ERROR_STATUS, type ApiErrorBody, type ApiErrorCode } from "../shared/contracts";

export type CachePolicy = "product" | "notFound" | "search" | "alternatives" | "staleFallback" | "none";

const DAY = 86_400;

/**
 * Browser: short max-age (repeat views within a session are free).
 * CDN: Netlify-CDN-Cache-Control is read by Netlify's edge only and shared by all users,
 * "durable" asks Netlify to share the cached response across edge nodes.
 * Header names and the durable directive must be verified by Nina against current Netlify docs.
 */
const POLICIES: Record<CachePolicy, Record<string, string>> = {
  product: {
    "Cache-Control": "public, max-age=300",
    "Netlify-CDN-Cache-Control": `public, durable, s-maxage=${DAY}, stale-while-revalidate=${DAY}`,
  },
  notFound: {
    "Cache-Control": "public, max-age=300",
    "Netlify-CDN-Cache-Control": `public, durable, s-maxage=${3 * 3600}`,
  },
  search: {
    "Cache-Control": "public, max-age=300",
    "Netlify-CDN-Cache-Control": `public, durable, s-maxage=${DAY}, stale-while-revalidate=${DAY}`,
    // Nina: only q is part of the CDN cache key, so extra query params cannot split the cache.
    "Netlify-Vary": "query=q",
  },
  alternatives: {
    "Cache-Control": "public, max-age=300",
    "Netlify-CDN-Cache-Control": `public, durable, s-maxage=${DAY}, stale-while-revalidate=${DAY}`,
  },
  staleFallback: {
    "Cache-Control": "public, max-age=60",
    "Netlify-CDN-Cache-Control": "public, s-maxage=60",
  },
  none: { "Cache-Control": "no-store" },
};

export function jsonResponse(body: unknown, cache: CachePolicy, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { ...POLICIES[cache], "X-Content-Type-Options": "nosniff" },
  });
}

export function errorResponse(
  error: ApiErrorCode,
  message: string,
  opts: { retryAfter?: number; headers?: Record<string, string>; cache?: CachePolicy } = {},
): Response {
  const body: ApiErrorBody = { error, message };
  const headers: Record<string, string> = { ...opts.headers };
  if (opts.retryAfter !== undefined) {
    body.retryAfter = Math.max(1, Math.ceil(opts.retryAfter));
    headers["Retry-After"] = String(body.retryAfter);
  }
  // The 3 h not found policy is for a real product 404 only; callers pass cache: "none" for unknown routes.
  const policy: CachePolicy = opts.cache ?? (error === "not_found" ? "notFound" : "none");
  const res = jsonResponse(body, policy, ERROR_STATUS[error]);
  for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
  return res;
}
