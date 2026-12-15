/** Small helpers shared by the routes (owner: Felix). */
import { errorResponse } from "../http";
import type { Loaded } from "../off/service";

type Failure = Extract<Loaded<unknown>, { ok: false }>;

export function failureResponse(f: Failure): Response {
  return errorResponse(f.error, f.message, f.retryAfter !== undefined ? { retryAfter: f.retryAfter } : {});
}
