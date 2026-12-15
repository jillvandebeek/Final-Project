/**
 * GET /api/search?q= (owner: Felix). Input is already normalised by server/router.ts.
 * Steps: cache key search:{lowercased q} -> throttle (search bucket) -> offFetch(searchUrl)
 * -> map products to ProductSummary -> jsonResponse(SearchResponse, "search").
 */
import { errorResponse } from "../http";

export async function searchProducts(query: string): Promise<Response> {
  return errorResponse("internal_error", `Not implemented yet: search ${query}`);
}
