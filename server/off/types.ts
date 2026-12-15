/**
 * Raw Open Food Facts shapes (owner: Felix). Server only: tsconfig.app.json cannot reach server/,
 * so these names never leak into the frontend. Every field is optional and typed `unknown` on
 * purpose: OFF data is crowdsourced, so the mapper (map.ts) checks each value before use.
 * Field names come from docs/02, docs/03, docs/04 and docs/samples.
 */

/** Plain JSON object as returned by JSON.parse. */
export type Json = Record<string, unknown>;

/** v3.6 product envelope: GET /api/v3.6/product/{code}.json (doc 02). */
export interface RawProductEnvelope {
  code?: unknown;
  status?: unknown; // "success" | "failure"
  result?: { id?: unknown }; // "product_found" | "product_not_found"
  product?: Json;
}

/** v2 search and legacy search body (doc 03): { count, page, page_size, products, skip }. */
export interface RawSearchBody {
  count?: unknown;
  products?: unknown;
}

/** v2 taxonomy body (doc 03): { "<tag>": { name: { en }, parents: [], children: [] } }. */
export type RawTaxonomyBody = Record<string, { parents?: unknown; name?: unknown } | undefined>;
