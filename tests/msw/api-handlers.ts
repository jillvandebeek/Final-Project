/**
 * MSW handlers for our own /api/* routes, used by React component tests (owner: Kai).
 * Bodies match shared/contracts.ts. Products come from shared/domain/__fixtures__/products.ts
 * (values from docs/samples). Override per test with server.use(...) for error states.
 */
import { http, HttpResponse, type HttpHandler } from "msw";
import type { AlternativesResponse, ApiErrorBody, ProductResponse, SearchResponse } from "../../shared/contracts";
import type { Product } from "../../shared/model";
import { bioTime, nutella, nutellaAlternatives, summary, unscored } from "../../shared/domain/__fixtures__/products";

export const META = { fetchedAt: "2026-12-15T10:00:00.000Z", stale: false };

export const apiProducts: Record<string, () => Product> = {
  "3017624010701": () => nutella(),
  "5400141101607": () => bioTime(),
  "5400000000001": () => unscored(),
  "8052575090360": () =>
    nutella({
      code: "8052575090360",
      name: "Nocciolata original",
      brand: "Rigoni di Asiago",
      quantityText: "270 g",
      quantityGrams: 270,
      green: { display: { grade: "c", score: 55, basis: "be" }, grade: "c", score: 55, estimated: false, missing: [] },
      offUrl: "https://world.openfoodfacts.org/product/8052575090360",
    }),
};

export function apiError(status: number, error: ApiErrorBody["error"], retryAfter?: number) {
  const body: ApiErrorBody = { error, message: "test", ...(retryAfter !== undefined ? { retryAfter } : {}) };
  return HttpResponse.json(body, { status, headers: retryAfter !== undefined ? { "Retry-After": String(retryAfter) } : undefined });
}

export function alternativesBody(code: string, overrides: Partial<AlternativesResponse> = {}): AlternativesResponse {
  return {
    code,
    status: "ok",
    category: "en:cocoa-and-hazelnuts-spreads",
    basis: "world",
    originalScore: 35,
    items: code === "3017624010701" ? nutellaAlternatives() : [],
    amongHighest: false,
    meta: META,
    ...overrides,
  };
}

export const searchBody: SearchResponse = {
  query: "hazelnut spread",
  total: 3,
  items: [
    summary({ code: "3017624010701", name: "Nutella", brand: "Ferrero", quantityText: "400 g", green: { status: "known", grade: "d", score: 35 } }),
    summary({
      code: "5400141101607",
      name: "Pâte à tartiner aux noisettes",
      brand: "Bio-Time",
      green: { status: "known", grade: "b", score: 61 },
      nutri: { status: "unknown", grade: null },
    }),
    summary({ code: "5400000000001", name: null, brand: "Test brand", green: { status: "unknown", grade: null, score: null } }),
  ],
  meta: META,
};

export const apiHandlers: HttpHandler[] = [
  http.get("*/api/product/:code", ({ params }) => {
    const make = apiProducts[String(params.code)];
    if (!make) return apiError(404, "not_found");
    const body: ProductResponse = { product: make(), meta: META };
    return HttpResponse.json(body);
  }),
  http.get("*/api/search", ({ request }) => {
    const q = new URL(request.url).searchParams.get("q") ?? "";
    if (q.toLowerCase().includes("nothing")) {
      return HttpResponse.json<SearchResponse>({ query: q, total: 0, items: [], meta: META });
    }
    return HttpResponse.json<SearchResponse>({ ...searchBody, query: q });
  }),
  http.get("*/api/alternatives/:code", ({ params }) => {
    const code = String(params.code);
    if (!apiProducts[code]) return apiError(404, "not_found");
    if (code === "5400000000001") return HttpResponse.json(alternativesBody(code, { status: "no_score", originalScore: null }));
    if (code === "3017624010701") return HttpResponse.json(alternativesBody(code));
    return HttpResponse.json(alternativesBody(code, { status: "none_better", originalScore: 61 }));
  }),
];
