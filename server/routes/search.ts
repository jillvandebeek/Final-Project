/**
 * GET /api/search?q= (owner: Felix). Input is already normalised by server/router.ts.
 * cache key search:{lowercased q} -> throttle (search bucket) -> offFetch(searchUrl) -> ProductSummary[].
 * Wrapped in searchByName() so the backend can move to Search-a-licious later without route changes.
 */
import type { SearchResponse } from "../../shared/contracts";
import { jsonResponse } from "../http";
import { newDeadline } from "../off/client";
import { searchByName } from "../off/service";
import { failureResponse } from "./respond";

export async function searchProducts(query: string): Promise<Response> {
  const res = await searchByName(query, newDeadline());
  if (!res.ok) return failureResponse(res);
  const body: SearchResponse = {
    query,
    total: res.data.total,
    items: res.data.items,
    meta: { fetchedAt: res.fetchedAt, stale: res.stale },
  };
  return jsonResponse(body, res.stale ? "staleFallback" : "search");
}
