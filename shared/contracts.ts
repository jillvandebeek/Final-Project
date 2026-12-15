/**
 * GreenCart internal HTTP API contracts (owner: Ada, solution-architect).
 * Full description: docs/specs/architecture.md section 5.
 *
 * Routes (all served by netlify/functions/api.ts through server/router.ts):
 *   GET /api/product/:code        -> ProductResponse
 *   GET /api/search?q=...         -> SearchResponse
 *   GET /api/alternatives/:code   -> AlternativesResponse
 * Any failure                     -> ApiErrorBody with the HTTP status from ERROR_STATUS.
 *
 * There is no basket endpoint in the first draft (ADR 003).
 */
import type { Alternative, Product, ProductSummary } from "./model";

export const API_PREFIX = "/api";

export const API_ROUTES = {
  product: (code: string) => `${API_PREFIX}/product/${encodeURIComponent(code)}`,
  search: (q: string) => `${API_PREFIX}/search?q=${encodeURIComponent(q)}`,
  alternatives: (code: string) => `${API_PREFIX}/alternatives/${encodeURIComponent(code)}`,
} as const;

/** Present on every success body. */
export interface ResponseMeta {
  /** ISO 8601 time the data was fetched from Open Food Facts (not the time of this response). */
  fetchedAt: string;
  /** true when Open Food Facts failed and we served an expired cache entry. UI may say "data may be outdated". */
  stale: boolean;
}

export interface ProductResponse {
  product: Product;
  meta: ResponseMeta;
}

export interface SearchResponse {
  /** The normalised query that was actually searched. */
  query: string;
  /** Total matches reported by Open Food Facts (count); items holds at most SEARCH_PAGE_SIZE. */
  total: number;
  items: ProductSummary[];
  meta: ResponseMeta;
}

/**
 * Why the list looks the way it does, so the UI can pick the right intent (green-score-rules 3.1 and 3.3):
 * - ok: MIN_ALTERNATIVES or more items
 * - few: 1 or 2 items after all tiers
 * - none_better: no candidate passed the filters
 * - no_category: no usable category on the product
 * - no_score: the original has no Green-Score, so "greener" cannot be claimed
 */
export type AlternativesStatus = "ok" | "few" | "none_better" | "no_category" | "no_score";

export interface AlternativesResponse {
  /** Code of the original product. */
  code: string;
  status: AlternativesStatus;
  /** Tier 1 category, e.g. "en:cocoa-and-hazelnuts-spreads"; null when none was usable. */
  category: string | null;
  /** Comparison basis: always "world" in the first draft (green-score-rules 3.4). */
  basis: "world";
  /** The original's world score, shown in the alternatives section for a like with like comparison. */
  originalScore: number | null;
  /** 0 to MAX_ALTERNATIVES items, best first. Empty is a normal 200 result, not an error. */
  items: Alternative[];
  /**
   * P11 (nudge-review, orchestrator decision): true only when at least 3 other scored products were
   * compared and none scores higher than the original. Only then may the UI say "one of the highest
   * Green-Scores in this category among the products we found". Added by Felix, 15 December 2026.
   */
  amongHighest: boolean;
  meta: ResponseMeta;
}

/* ------------------------------------------------------------------ */
/* Error model                                                         */
/* ------------------------------------------------------------------ */

export const API_ERROR_CODES = [
  "invalid_input",
  "not_found",
  "method_not_allowed",
  "rate_limited",
  "upstream_unavailable",
  "internal_error",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const ERROR_STATUS: Record<ApiErrorCode, number> = {
  invalid_input: 400, // bad barcode, empty or too long query
  not_found: 404, // product not in Open Food Facts, or unknown /api route
  method_not_allowed: 405, // anything but GET (and HEAD)
  rate_limited: 429, // our throttle budget is used up, or OFF kept answering 429; see retryAfter
  upstream_unavailable: 503, // OFF 5xx, HTML 503 "login required", non JSON, timeout, network error
  internal_error: 500, // bug on our side
};

/** Body of every non 2xx response. `message` is for logs and developers, never shown raw to users. */
export interface ApiErrorBody {
  error: ApiErrorCode;
  message: string;
  /** Seconds the client should wait before trying again (also sent as the Retry-After header). */
  retryAfter?: number;
}

/* ------------------------------------------------------------------ */
/* Limits shared by client and server                                  */
/* ------------------------------------------------------------------ */

export const SEARCH_QUERY_MIN = 2;
export const SEARCH_QUERY_MAX = 100;
export const SEARCH_PAGE_SIZE = 20;
export const MIN_ALTERNATIVES = 3;
export const MAX_ALTERNATIVES = 5;
/** Search tiers per alternatives request (green-score-rules 3.3); plus at most 1 taxonomy call for tier 3. */
export const MAX_ALTERNATIVE_SEARCHES = 3;
