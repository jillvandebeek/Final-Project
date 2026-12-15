/**
 * Single entry for every /api/* request (owner: Ada for the route table and validation;
 * Felix may extend). Used by netlify/functions/api.ts in production and by
 * dev/api-dev-plugin.ts under `npm run dev`, and called directly by integration tests.
 */
import { normaliseQuery, isValidBarcode } from "../shared/validation";
import { SEARCH_QUERY_MAX, SEARCH_QUERY_MIN } from "../shared/contracts";
import { errorResponse } from "./http";
import { getProduct } from "./routes/product";
import { searchProducts } from "./routes/search";
import { getAlternatives } from "./routes/alternatives";

/** Accept both the pretty path and the raw function path (in case Nina routes with a redirect). */
const PREFIXES = ["/api/", "/.netlify/functions/api/"];

function routeSegments(pathname: string): string[] | null {
  const prefix = PREFIXES.find((p) => pathname.startsWith(p));
  if (!prefix) return null;
  return pathname.slice(prefix.length).split("/").filter(Boolean).map(safeDecode);
}

/** Malformed percent encoding (for example "%E0%A4%A") gives a 400, not a 500 (security review 2026-12-15). */
function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return "\u0000invalid";
  }
}

export async function handleApiRequest(req: Request): Promise<Response> {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      return errorResponse("method_not_allowed", "Only GET is supported", { headers: { Allow: "GET, HEAD" } });
    }
    const url = new URL(req.url);
    const segments = routeSegments(url.pathname);
    const [route, param, extra] = segments ?? [];

    if ((route === "product" || route === "alternatives") && param !== undefined && extra === undefined) {
      if (!isValidBarcode(param)) {
        return errorResponse("invalid_input", "Barcode must be 8 to 14 digits");
      }
      return route === "product" ? await getProduct(param) : await getAlternatives(param);
    }

    if (route === "search" && param === undefined) {
      const q = normaliseQuery(url.searchParams.get("q") ?? "");
      if (q === null) {
        return errorResponse("invalid_input", `Query must be ${SEARCH_QUERY_MIN} to ${SEARCH_QUERY_MAX} characters`);
      }
      return await searchProducts(q);
    }

    return errorResponse("not_found", "Unknown API route", { cache: "none" });
  } catch (err) {
    // No request dumps or personal data in logs (building-netlify-functions skill).
    console.error("api: unhandled error", err instanceof Error ? err.message : String(err));
    return errorResponse("internal_error", "Unexpected server error");
  }
}
