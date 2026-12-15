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

/** Server codes plus two client only cases. */
export type ClientErrorCode = ApiErrorCode | "network_error" | "invalid_response";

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

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { headers: { Accept: "application/json" }, signal });
  } catch {
    throw new ApiClientError("network_error", "Network request failed");
  }
  const isJson = res.headers.get("content-type")?.includes("application/json") ?? false;
  if (!isJson) throw new ApiClientError("invalid_response", "Response is not JSON", res.status);
  const body: unknown = await res.json();
  if (!res.ok) {
    const err = body as Partial<ApiErrorBody>;
    throw new ApiClientError(err.error ?? "internal_error", err.message ?? "Request failed", res.status, err.retryAfter ?? null);
  }
  return body as T;
}

export const api = {
  product: (code: string, signal?: AbortSignal) => getJson<ProductResponse>(API_ROUTES.product(code), signal),
  search: (q: string, signal?: AbortSignal) => getJson<SearchResponse>(API_ROUTES.search(q), signal),
  alternatives: (code: string, signal?: AbortSignal) =>
    getJson<AlternativesResponse>(API_ROUTES.alternatives(code), signal),
};
