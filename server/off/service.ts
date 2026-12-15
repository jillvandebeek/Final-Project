/**
 * Cached Open Food Facts reads, already mapped to the internal model (owner: Felix).
 * cache (fresh) -> offFetch -> map -> cache; on failure serve a stale entry when one exists.
 * Keys and TTLs: architecture section 7 (docs/07 section 5).
 */
import type { Product, ProductSummary } from "../../shared/model";
import { getConfig } from "../config";
import { offFetch, type OffErrorCode, type OffResult } from "./client";
import { offCache, TTL } from "./cache";
import { CATEGORY_TAG_PATTERN, alternativesUrl, legacyCategoryUrl, productUrl, searchUrl, taxonomyUrl } from "./endpoints";
import { isProductNotFound, mapProduct, mapSearch, mapTaxonomyParents } from "./map";
import { SEARCH_PAGE_SIZE } from "../../shared/contracts";

export type Loaded<T> =
  | { ok: true; data: T; fetchedAt: string; stale: boolean }
  | { ok: false; error: OffErrorCode; message: string; retryAfter?: number };

/** Cached value: the data, or null for a remembered "not found". */
async function cached<T>(
  key: string,
  ttlMs: number,
  load: () => Promise<OffResult<T>>,
): Promise<Loaded<T>> {
  const hit = offCache.get<T | null>(key);
  if (hit?.fresh) {
    return hit.value === null
      ? { ok: false, error: "not_found", message: "Product not found (cached)" }
      : { ok: true, data: hit.value, fetchedAt: hit.fetchedAt, stale: false };
  }
  const res = await load();
  if (res.ok) {
    const fetchedAt = offCache.set(key, res.data, ttlMs);
    return { ok: true, data: res.data, fetchedAt, stale: false };
  }
  if (res.error === "not_found") {
    offCache.set(key, null, TTL.notFound);
    return res;
  }
  if (hit && hit.value !== null) {
    console.info(`off serving stale ${key.split(":")[0]} after ${res.error}`);
    return { ok: true, data: hit.value, fetchedAt: hit.fetchedAt, stale: true };
  }
  return res;
}

function then<A, B>(res: OffResult<A>, f: (a: A) => B): OffResult<B> {
  return res.ok ? { ok: true, data: f(res.data) } : res;
}

export function loadProduct(code: string, deadline: number): Promise<Loaded<Product>> {
  return cached(`product:${code}`, TTL.product, async () => {
    const res = await offFetch(productUrl(getConfig(), code), { kind: "product", deadline, label: "product" });
    if (res.ok && isProductNotFound(res.data)) return { ok: false, error: "not_found", message: "Product not found" };
    return then(res, (raw) => mapProduct(raw, code));
  });
}

export function searchByName(query: string, deadline: number): Promise<Loaded<{ total: number; items: ProductSummary[] }>> {
  return cached(`search:${query.toLowerCase()}`, TTL.search, async () => {
    const res = await offFetch(searchUrl(getConfig(), query, SEARCH_PAGE_SIZE), { kind: "search", deadline, label: "search" });
    return then(res, (raw) => {
      const mapped = mapSearch(raw);
      return { total: mapped.total, items: mapped.items.slice(0, SEARCH_PAGE_SIZE) };
    });
  });
}

/**
 * Category candidates (mapped summaries); shared by every product in that category.
 * v2 search first; when it answers with the HTML "login required" page, the same tier is tried ONCE
 * through the legacy tag criteria search (same ecoscore_* names, same mapping, same search bucket).
 */
export function searchCategory(category: string, belgiumOnly: boolean, deadline: number): Promise<Loaded<ProductSummary[]>> {
  if (!CATEGORY_TAG_PATTERN.test(category)) {
    return Promise.resolve({ ok: false, error: "upstream_unavailable", message: "Invalid category tag" });
  }
  return cached(`alt:${category}:${belgiumOnly ? "be" : "world"}`, TTL.alternatives, async () => {
    const cfg = getConfig();
    let res = await offFetch(alternativesUrl(cfg, category, belgiumOnly), { kind: "search", deadline, label: "alternatives" });
    if (!res.ok && res.blocked) {
      res = await offFetch(legacyCategoryUrl(cfg, category, belgiumOnly), { kind: "search", deadline, label: "alternatives-legacy" });
    }
    return then(res, (raw) => mapSearch(raw).items);
  });
}

export function loadParents(category: string, deadline: number): Promise<Loaded<string[]>> {
  return cached(`tax:${category}`, TTL.taxonomy, async () => {
    const res = await offFetch(taxonomyUrl(getConfig(), category), { kind: "search", deadline, label: "taxonomy" });
    return then(res, (raw) => mapTaxonomyParents(raw, category));
  });
}
