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
 *   uses a 15 s deadline. `rateLimit` is a proposal for Sam, not enabled (free plan support unverified).
 */
export const config: Config = {
  path: "/api/*",
};
