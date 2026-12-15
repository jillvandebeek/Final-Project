/**
 * Offline data from docs/samples (owner: Felix). Used by OFF_MODE=fixtures (offline demo) and by the
 * MSW handlers in tests/msw/off-handlers.ts, so both serve exactly the same real responses.
 * Imported statically so esbuild bundles the JSON into the function.
 *
 * The Nutella product is the merge of two real responses for the same barcode: the basic fields
 * sample and the Green-Score breakdown sample (the trimmed samples each hold part of PRODUCT_FIELDS).
 */
import nutellaBasic from "../../docs/samples/product-v3.6-nutella-basic.json";
import nutellaBreakdown from "../../docs/samples/product-v3.6-nutella-green-score-breakdown.json";
import biotime from "../../docs/samples/product-v3.6-biotime-organic-spread.json";
import notFound from "../../docs/samples/product-v3.6-not-found.json";
import legacySearch from "../../docs/samples/search-legacy-full-text.json";
import categorySearch from "../../docs/samples/search-v2-category-and-country.json";
import taxonomyEntry from "../../docs/samples/taxonomy-v2-entry.json";

export const fixtureProducts: Record<string, unknown> = {
  "3017624010701": {
    ...nutellaBasic,
    product: { ...nutellaBasic.product, ...nutellaBreakdown.product },
  },
  "5400141101607": biotime,
};

export const fixtureBodies = { notFound, legacySearch, categorySearch, taxonomyEntry } as const;

/** Answer an OFF URL from the fixtures, the way OFF would (status + JSON body). */
export function fixtureResponse(url: string): { status: number; body: unknown } {
  const u = new URL(url);
  const product = /^\/api\/v3\.6\/product\/(\d+)\.json$/.exec(u.pathname);
  if (product) {
    const body = fixtureProducts[product[1] ?? ""];
    return body ? { status: 200, body } : { status: 404, body: notFound };
  }
  if (u.pathname === "/cgi/search.pl") return { status: 200, body: legacySearch };
  if (u.pathname === "/api/v2/search") return { status: 200, body: categorySearch };
  if (u.pathname === "/api/v2/taxonomy") return { status: 200, body: taxonomyEntry };
  return { status: 404, body: { status: "failure" } };
}
