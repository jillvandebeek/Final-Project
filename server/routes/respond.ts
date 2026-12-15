/** Small helpers shared by the routes (owner: Felix). */
import type { ApiErrorCode } from "../../shared/contracts";
import { errorResponse } from "../http";
import type { Loaded } from "../off/service";

type Failure = Extract<Loaded<unknown>, { ok: false }>;

/**
 * Public messages for upstream failures (Sam, security review 2026-12-15). The internal message
 * (network error text, OFF status codes, throttle state) stays in the function log only and is
 * never sent to the client.
 */
const PUBLIC_MESSAGES: Partial<Record<ApiErrorCode, string>> = {
  not_found: "Product not found",
  rate_limited: "Too many requests, try again later",
  upstream_unavailable: "Product data is temporarily unavailable",
};

export function failureResponse(f: Failure): Response {
  if (f.error !== "not_found" && !process.env.VITEST) console.info(`api upstream failure error=${f.error} detail=${f.message}`);
  const message = PUBLIC_MESSAGES[f.error] ?? "Request failed";
  return errorResponse(f.error, message, f.retryAfter !== undefined ? { retryAfter: f.retryAfter } : {});
}
