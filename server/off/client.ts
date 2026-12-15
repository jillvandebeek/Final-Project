/**
 * The one Open Food Facts HTTP client (owner: Felix). Contract: building-resilient-api-clients skill,
 * rules: architecture section 7 and ADR 002.
 *
 * Per attempt: throttle token -> fetch with User-Agent and a timeout -> classify.
 *  - network error, timeout, 429, 5xx with JSON: retry after 2 s, 4 s (+0..500 ms jitter), max 3 attempts,
 *    Retry-After honoured, never past the request deadline.
 *  - content type not JSON (the HTML 503 "login required" page): upstream_unavailable, NO retry.
 *  - 404 on a product read: not_found (v3.6 product_not_found is a normal result).
 *  - other 4xx: upstream_unavailable, no retry (our request is wrong; logged).
 * Callers only pass URLs built by endpoints.ts; nothing from the client request reaches this file.
 */
import { getConfig } from "../config";
import { fixtureResponse } from "./fixtures";
import { takeToken, type BucketKind } from "./throttle";

export type OffErrorCode = "not_found" | "rate_limited" | "upstream_unavailable";

export type OffResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: OffErrorCode;
      retryAfter?: number;
      message: string;
      /** true when OFF answered with a non JSON page (the HTML 503 "login required" block). */
      blocked?: boolean;
    };

export interface OffFetchOptions {
  /** Throttle bucket and log label. "product" also maps 404 to not_found. */
  kind: BucketKind;
  /** Epoch ms after which no new attempt or wait may start (15 s per incoming request). */
  deadline: number;
  /** Log label, e.g. "product", "search", "alternatives", "taxonomy". */
  label?: string;
}

/** Tunables; tests shrink them with configureClient(). */
export interface ClientSettings {
  timeoutMs: number;
  backoffMs: readonly number[];
  jitterMs: number;
  maxAttempts: number;
  sleep: (ms: number) => Promise<void>;
  random: () => number;
}

const DEFAULTS: ClientSettings = {
  timeoutMs: 5_000,
  backoffMs: [2_000, 4_000],
  jitterMs: 500,
  maxAttempts: 3,
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  random: Math.random,
};

let settings: ClientSettings = { ...DEFAULTS };

export function configureClient(partial: Partial<ClientSettings>): void {
  settings = { ...settings, ...partial };
}
export function resetClient(): void {
  settings = { ...DEFAULTS };
}

export const REQUEST_DEADLINE_MS = 15_000;
export function newDeadline(): number {
  return Date.now() + REQUEST_DEADLINE_MS;
}

type Attempt =
  | { kind: "ok"; data: unknown }
  | { kind: "final"; error: OffErrorCode; message: string; retryAfter?: number; blocked?: boolean }
  | { kind: "retry"; error: OffErrorCode; message: string; retryAfterMs?: number };

function log(label: string, status: number | string, ms: number, attempt: number): void {
  if (process.env.VITEST) return;
  // Path only, never the query string (it can hold user search text).
  console.info(`off ${label} status=${status} ms=${Math.round(ms)} attempt=${attempt}`);
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const s = Number(value);
  if (Number.isFinite(s) && s >= 0) return s * 1000;
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : undefined;
}

async function attemptOnce(url: string, kind: BucketKind): Promise<Attempt> {
  const cfg = getConfig();
  if (cfg.offMode === "fixtures") {
    const { status, body } = fixtureResponse(url);
    if (status === 404 && kind === "product") return { kind: "final", error: "not_found", message: "Product not found (fixtures)" };
    if (status !== 200) return { kind: "final", error: "upstream_unavailable", message: `Fixture status ${status}` };
    return { kind: "ok", data: structuredClone(body) };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), settings.timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": cfg.userAgent, Accept: "application/json" },
      signal: controller.signal,
    });
    const isJson = (res.headers.get("content-type") ?? "").toLowerCase().includes("application/json");

    if (res.status === 429) {
      return { kind: "retry", error: "rate_limited", message: "OFF answered 429", retryAfterMs: parseRetryAfter(res.headers.get("retry-after")) };
    }
    if (res.status === 404 && kind === "product") return { kind: "final", error: "not_found", message: "Product not found" };
    if (!isJson) {
      // HTML 503 "login required" and any other non JSON answer: do not retry (docs/03 findings 1 and 2).
      return { kind: "final", error: "upstream_unavailable", message: `OFF answered ${res.status} without JSON`, blocked: true };
    }
    if (res.status >= 500) {
      return { kind: "retry", error: "upstream_unavailable", message: `OFF answered ${res.status}`, retryAfterMs: parseRetryAfter(res.headers.get("retry-after")) };
    }
    if (res.status < 200 || res.status >= 300) {
      console.error(`off request rejected status=${res.status}`);
      return { kind: "final", error: "upstream_unavailable", message: `OFF answered ${res.status}` };
    }
    try {
      return { kind: "ok", data: await res.json() };
    } catch {
      return { kind: "final", error: "upstream_unavailable", message: "OFF sent invalid JSON" };
    }
  } catch (err) {
    const timedOut = controller.signal.aborted;
    return { kind: "retry", error: "upstream_unavailable", message: timedOut ? "OFF timed out" : `Network error: ${err instanceof Error ? err.message : String(err)}` };
  } finally {
    clearTimeout(timer);
  }
}

export async function offFetch(url: string, opts: OffFetchOptions): Promise<OffResult<unknown>> {
  const label = opts.label ?? opts.kind;
  let last: Extract<Attempt, { kind: "retry" }> | undefined;
  for (let attempt = 1; attempt <= settings.maxAttempts; attempt++) {
    if (attempt > 1 && last) {
      const base = settings.backoffMs[Math.min(attempt - 2, settings.backoffMs.length - 1)] ?? 0;
      const wait = Math.max(base + settings.random() * settings.jitterMs, last.retryAfterMs ?? 0);
      if (Date.now() + wait > opts.deadline) break;
      await settings.sleep(wait);
    }
    const token = await takeToken(opts.kind, Math.max(0, Math.min(2_000, opts.deadline - Date.now())));
    if (!token.ok) {
      return { ok: false, error: "rate_limited", retryAfter: token.retryAfterSec, message: "GreenCart OFF budget used up" };
    }
    const started = Date.now();
    const result = await attemptOnce(url, opts.kind);
    log(label, result.kind === "ok" ? 200 : result.error, Date.now() - started, attempt);
    if (result.kind === "ok") return { ok: true, data: result.data };
    if (result.kind === "final") {
      return { ok: false, error: result.error, message: result.message, retryAfter: result.retryAfter, blocked: result.blocked };
    }
    last = result;
  }
  const fail = last ?? { error: "upstream_unavailable" as const, message: "No attempt made" };
  return {
    ok: false,
    error: fail.error,
    message: `${fail.message} (gave up)`,
    retryAfter: fail.error === "rate_limited" ? Math.max(1, Math.ceil((last?.retryAfterMs ?? 20_000) / 1000)) : undefined,
  };
}
