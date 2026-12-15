/**
 * GET /api/product/:code (owner: Felix). Input is already validated by server/router.ts.
 * Steps: cache -> throttle -> offFetch(productUrl) -> 404 = not_found -> map to Product -> cache.
 * Success: jsonResponse(ProductResponse, "product"). Not found: errorResponse("not_found", ...).
 */
import { errorResponse } from "../http";

export async function getProduct(code: string): Promise<Response> {
  return errorResponse("internal_error", `Not implemented yet: product ${code}`);
}
