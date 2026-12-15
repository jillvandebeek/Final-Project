/**
 * Typed client for our own /api/* routes (owner: Kai). The browser NEVER calls Open Food Facts.
 * Contract: shared/contracts.ts. Use with React Query; do not add client retries for
 * rate_limited or upstream_unavailable (the server already retried; show the state instead).
 */
import {
  API_ROUTES,
  type AlternativesResponse,
  type ApiErrorBody,
  type ApiErrorCode,
  type ProductResponse,
  type SearchResponse,
} from "@shared/contracts";

/** Server codes plus client only cases (offline, non JSON, client timeout). */
export type ClientErrorCode = ApiErrorCode | "network_error" | "invalid_response" | "timeout";

/**
 * Client side deadline. The function has a 15 s deadline for Open Food Facts (architecture 7),
 * so 20 s covers a slow cold start; after that we show the timeout state (GC-12 criterion 7).
 */
export const CLIENT_TIMEOUT_MS = 20_000;

export class ApiClientError extends Error {
  readonly code: ClientErrorCode;
  readonly status: number | null;
  readonly retryAfter: number | null;

  constructor(code: ClientErrorCode, message: string, status: number | null = null, retryAfter: number | null = null) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function parseRetryAfter(body: Partial<ApiErrorBody>, header: string | null): number | null {
  if (typeof body.retryAfter === "number" && Number.isFinite(body.retryAfter)) return Math.max(0, Math.ceil(body.retryAfter));
  const h = header === null ? NaN : Number(header);
  return Number.isFinite(h) ? Math.max(0, Math.ceil(h)) : null;
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, CLIENT_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  let res: Response;
  try {
    res = await fetch(path, { headers: { Accept: "application/json" }, signal: controller.signal });
  } catch (err) {
    if (timedOut) throw new ApiClientError("timeout", "Request timed out");
    if (signal?.aborted) throw err;
    throw new ApiClientError("network_error", "Network request failed");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
  const isJson = res.headers.get("content-type")?.includes("application/json") ?? false;
  if (!isJson) throw new ApiClientError("invalid_response", "Response is not JSON", res.status);
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new ApiClientError("invalid_response", "Response JSON could not be parsed", res.status);
  }
  if (!res.ok) {
    const err = (body ?? {}) as Partial<ApiErrorBody>;
    throw new ApiClientError(
      err.error ?? "internal_error",
      err.message ?? "Request failed",
      res.status,
      parseRetryAfter(err, res.headers.get("retry-after")),
    );
  }
  return body as T;
}

export const api = {
  product: (code: string, signal?: AbortSignal) => getJson<ProductResponse>(API_ROUTES.product(code), signal),
  search: (q: string, signal?: AbortSignal) => getJson<SearchResponse>(API_ROUTES.search(q), signal),
  alternatives: (code: string, signal?: AbortSignal) =>
    getJson<AlternativesResponse>(API_ROUTES.alternatives(code), signal),
};

/** UI state for an error (ux-flows 4.6 and the mapping comment in copy.en.ts). */
export type ErrorKind = "rate_limited" | "unavailable" | "offline" | "timeout" | "not_found" | "invalid" | "generic";

export function errorKind(err: unknown): ErrorKind {
  if (!(err instanceof ApiClientError)) return "generic";
  switch (err.code) {
    case "rate_limited":
      return "rate_limited";
    case "upstream_unavailable":
    case "invalid_response":
      return "unavailable";
    case "network_error":
      return typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "unavailable";
    case "timeout":
      return "timeout";
    case "not_found":
      return "not_found";
    case "invalid_input":
      return "invalid";
    default:
      return "generic";
  }
}

export function retryAfterOf(err: unknown): number | null {
  return err instanceof ApiClientError ? err.retryAfter : null;
}
