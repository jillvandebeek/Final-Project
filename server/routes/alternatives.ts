/**
 * GET /api/alternatives/:code (owner: Felix). Input is already validated by server/router.ts.
 * Steps: load product (same cache and throttle as the product route) -> pickCategories ->
 * at most 2 v2 searches (cache key alt:{category}:{be|world}) -> rankAlternatives ->
 * jsonResponse(AlternativesResponse, "alternatives"). Product missing: not_found.
 */
import { errorResponse } from "../http";

export async function getAlternatives(code: string): Promise<Response> {
  return errorResponse("internal_error", `Not implemented yet: alternatives ${code}`);
}
