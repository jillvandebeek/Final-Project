/**
 * GET /api/product/:code (owner: Felix). Input is already validated by server/router.ts.
 * cache -> throttle -> offFetch(productUrl) -> 404 = not_found -> map to Product -> cache.
 */
import type { ProductResponse } from "../../shared/contracts";
import { jsonResponse } from "../http";
import { newDeadline } from "../off/client";
import { loadProduct } from "../off/service";
import { failureResponse } from "./respond";

export async function getProduct(code: string): Promise<Response> {
  const res = await loadProduct(code, newDeadline());
  if (!res.ok) return failureResponse(res);
  const body: ProductResponse = { product: res.data, meta: { fetchedAt: res.fetchedAt, stale: res.stale } };
  return jsonResponse(body, res.stale ? "staleFallback" : "product");
}
