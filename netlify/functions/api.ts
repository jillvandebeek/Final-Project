/**
 * The only Netlify Function: every /api/* request lands here (ADR 002).
 * Keep this file thin; logic lives in server/. Owner: Felix (code), Nina (config).
 */
import type { Config } from "@netlify/functions";
import { handleApiRequest } from "../../server/router";

export default async (req: Request): Promise<Response> => handleApiRequest(req);

/**
 * Netlify config (owner: Nina). Verified against @netlify/functions 7.0.0 types; see docs/specs/netlify.md.
 * - `path` routes /api/* here; it is served before the SPA rules in netlify.toml.
 * - No `method` filter on purpose: the Config type has no "HEAD", and a filtered request would fall
 *   through to the SPA 404 rule (HTML). The router answers HEAD and returns a JSON 405 for the rest.
 * - Timeout stays at the platform default (SYNCHRONOUS_FUNCTION_TIMEOUT = 30 s); the OFF client
 *   uses a 15 s deadline.
 * - `rateLimit` (Sam, security review 2026-12-15): per visitor IP and domain, 100 requests per 60 s window.
 *   The option and its fields (windowSize, windowLimit, aggregateBy) are confirmed in the installed
 *   @netlify/functions 7.0.0 types (RateLimitConfig). Plan availability and whether CDN cache hits count
 *   are UNVERIFIED (docs.netlify.com blocked from the sandbox): check on the deploy preview.
 *   A normal session needs far fewer requests; a basket "check alternatives" run is at most 50 calls.
 */
export const config: Config = {
  path: "/api/*",
  rateLimit: {
    windowSize: 60,
    windowLimit: 100,
    aggregateBy: ["ip", "domain"],
  },
};
