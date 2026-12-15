/**
 * Router integration tests with MSW standing in for Open Food Facts (owner: Felix).
 * No test can reach the real API: tests/setup.ts fails on any unhandled request.
 */
import { http, HttpResponse, delay } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { handleApiRequest } from "../../server/router";
import { configureClient } from "../../server/off/client";
import { offCache } from "../../server/off/cache";
import { resetOffState } from "../../server/off/state";
import { DEFAULT_USER_AGENT } from "../../server/config";
import { fixtureProducts } from "../../server/off/fixtures";
import type { AlternativesResponse, ApiErrorBody, ProductResponse, SearchResponse } from "../../shared/contracts";
import { server } from "../msw/server";
import { OFF, loginRequiredHtml } from "../msw/off-handlers";

const call = (path: string) => handleApiRequest(new Request(`http://localhost${path}`));
const sleeps: number[] = [];
const seen: Request[] = [];
const record = ({ request }: { request: Request }) => {
  seen.push(request.clone());
};

beforeEach(() => {
  resetOffState();
  sleeps.length = 0;
  seen.length = 0;
  configureClient({ sleep: async (ms) => void sleeps.push(ms), random: () => 0.5, timeoutMs: 100 });
  server.events.on("request:start", record);
});
afterEach(() => {
  server.events.removeAllListeners();
  delete process.env.OFF_MODE;
  delete process.env.OFF_USER_AGENT;
});

const nutellaWith = (patch: Record<string, unknown>) => {
  const base = fixtureProducts["3017624010701"] as { product: Record<string, unknown> };
  return { ...base, product: { ...base.product, ...patch } };
};
const v2 = (products: Record<string, unknown>[]) => ({ count: products.length, page: 1, page_size: 50, products, skip: 0 });
const cand = (code: string, score: number, extra: Record<string, unknown> = {}) => ({
  code,
  product_name: `Spread ${code}`,
  ecoscore_grade: score >= 60 ? "b" : score >= 45 ? "c" : "d",
  ecoscore_score: score,
  nutriscore_grade: "e",
  ...extra,
});

describe("GET /api/product/:code", () => {
  it("returns the mapped product with cache headers, User-Agent, fields, cc and lc", async () => {
    const res = await call("/api/product/3017624010701");
    expect(res.status).toBe(200);
    const body = (await res.json()) as ProductResponse;
    expect(body.product.green.display).toEqual({ grade: "d", score: 35, basis: "be" });
    expect(body.meta.stale).toBe(false);
    expect(res.headers.get("Netlify-CDN-Cache-Control")).toContain("s-maxage=86400");
    const req = seen[0]!;
    expect(req.headers.get("user-agent")).toBe(DEFAULT_USER_AGENT);
    const url = new URL(req.url);
    expect(url.pathname).toBe("/api/v3.6/product/3017624010701.json");
    expect(url.searchParams.get("fields")).toContain("environmental_score_data.agribalyse");
    expect(url.searchParams.get("cc")).toBe("be");
    expect(url.searchParams.get("lc")).toBe("en");
  });

  it("uses OFF_USER_AGENT when set", async () => {
    process.env.OFF_USER_AGENT = "GreenCart/0.1 (test)";
    await call("/api/product/3017624010701");
    expect(seen[0]!.headers.get("user-agent")).toBe("GreenCart/0.1 (test)");
  });

  it("serves the second call from memory cache", async () => {
    await call("/api/product/3017624010701");
    await call("/api/product/3017624010701");
    expect(seen).toHaveLength(1);
  });

  it("maps the v3.6 404 product_not_found to 404 not_found and caches it", async () => {
    const res = await call("/api/product/0000000000017");
    expect(res.status).toBe(404);
    expect(((await res.json()) as ApiErrorBody).error).toBe("not_found");
    expect(res.headers.get("Netlify-CDN-Cache-Control")).toContain("s-maxage=10800");
    await call("/api/product/0000000000017");
    expect(seen).toHaveLength(1);
  });

  it("rejects invalid input without calling OFF", async () => {
    for (const path of ["/api/product/1234567", "/api/product/123456789012345", "/api/product/12a45678", "/api/product/https%3A%2F%2Fevil.example"]) {
      expect((await call(path)).status).toBe(400);
    }
    expect(seen).toHaveLength(0);
  });

  it("retries 429 with backoff and then succeeds", async () => {
    let n = 0;
    server.use(
      http.get(`${OFF}/api/v3.6/product/:file`, () =>
        ++n < 3 ? HttpResponse.json({ status: "failure" }, { status: 429 }) : HttpResponse.json(fixtureProducts["3017624010701"] as object),
      ),
    );
    const res = await call("/api/product/3017624010701");
    expect(res.status).toBe(200);
    expect(n).toBe(3);
    expect(sleeps).toEqual([2250, 4250]); // 2 s and 4 s plus jitter (random 0.5 x 500 ms)
  });

  it("gives 429 rate_limited with Retry-After after 3 OFF 429 answers", async () => {
    server.use(http.get(`${OFF}/api/v3.6/product/:file`, () => HttpResponse.json({}, { status: 429, headers: { "Retry-After": "3" } })));
    const res = await call("/api/product/3017624010701");
    expect(res.status).toBe(429);
    expect(seen).toHaveLength(3);
    expect(res.headers.get("Retry-After")).toBe("3");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("retries a JSON 5xx and gives 503 upstream_unavailable", async () => {
    server.use(http.get(`${OFF}/api/v3.6/product/:file`, () => HttpResponse.json({}, { status: 502 })));
    const res = await call("/api/product/3017624010701");
    expect(res.status).toBe(503);
    expect(seen).toHaveLength(3);
  });

  it("does not retry a 400 from OFF", async () => {
    server.use(http.get(`${OFF}/api/v3.6/product/:file`, () => HttpResponse.json({}, { status: 400 })));
    expect((await call("/api/product/3017624010701")).status).toBe(503);
    expect(seen).toHaveLength(1);
  });

  it("times out, retries, then gives 503", async () => {
    server.use(http.get(`${OFF}/api/v3.6/product/:file`, async () => { await delay(1000); return HttpResponse.json({}); }));
    const res = await call("/api/product/3017624010701");
    expect(res.status).toBe(503);
    // Public message is generic since the security review (2026-12-15); "timed out" stays in the log only.
    expect(((await res.json()) as ApiErrorBody).error).toBe("upstream_unavailable");
    expect(seen).toHaveLength(3);
  });

  it("serves a stale entry with meta.stale when OFF fails after expiry", async () => {
    await call("/api/product/3017624010701");
    // expire the entry by rewriting it with a past TTL
    const hit = offCache.get("product:3017624010701");
    offCache.set("product:3017624010701", hit!.value, -1);
    server.use(http.get(`${OFF}/api/v3.6/product/:file`, () => loginRequiredHtml()));
    const res = await call("/api/product/3017624010701");
    expect(res.status).toBe(200);
    expect(((await res.json()) as ProductResponse).meta.stale).toBe(true);
    expect(res.headers.get("Netlify-CDN-Cache-Control")).toBe("public, s-maxage=60");
  });

  it("answers 429 from our own throttle once the product bucket is empty", async () => {
    server.use(http.get(`${OFF}/api/v3.6/product/:file`, () => HttpResponse.json(fixtureProducts["3017624010701"] as object)));
    const codes = Array.from({ length: 13 }, (_, i) => String(10000000 + i));
    const statuses: number[] = [];
    for (const c of codes) statuses.push((await call(`/api/product/${c}`)).status);
    expect(statuses.slice(0, 12).every((s) => s === 200)).toBe(true);
    expect(statuses[12]).toBe(429);
    expect(seen).toHaveLength(12);
  });
});

describe("GET /api/search", () => {
  it("returns summaries from the legacy search with the right parameters", async () => {
    const res = await call("/api/search?q=%20Nutella%20%20spread%20");
    expect(res.status).toBe(200);
    const body = (await res.json()) as SearchResponse;
    expect(body.query).toBe("Nutella spread");
    expect(body.total).toBe(1440);
    expect(body.items[0]).toMatchObject({ code: "3017620422003", name: "Nutella", green: { grade: "f", score: 12 } });
    const url = new URL(seen[0]!.url);
    expect(url.pathname).toBe("/cgi/search.pl");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ search_terms: "Nutella spread", json: "1", search_simple: "1", action: "process", page_size: "20" });
    expect(url.searchParams.get("fields")).toContain("ecoscore_score");
    expect(res.headers.get("Netlify-Vary")).toBe("query=q");
  });

  it("caches by lowercased query", async () => {
    await call("/api/search?q=Nutella");
    await call("/api/search?q=nutella");
    expect(seen).toHaveLength(1);
  });

  it("treats the HTML 503 login page as upstream_unavailable without retry", async () => {
    server.use(http.get(`${OFF}/cgi/search.pl`, () => loginRequiredHtml()));
    const res = await call("/api/search?q=nutella");
    expect(res.status).toBe(503);
    expect(((await res.json()) as ApiErrorBody).error).toBe("upstream_unavailable");
    expect(seen).toHaveLength(1);
    expect(sleeps).toEqual([]);
  });

  it("rejects a query longer than 100 characters", async () => {
    expect((await call(`/api/search?q=${"a".repeat(101)}`)).status).toBe(400);
    expect(seen).toHaveLength(0);
  });

  it("zero results is a normal 200", async () => {
    server.use(http.get(`${OFF}/cgi/search.pl`, () => HttpResponse.json(v2([]))));
    const body = (await (await call("/api/search?q=zzzz")).json()) as SearchResponse;
    expect(body.items).toEqual([]);
  });
});

describe("GET /api/alternatives/:code", () => {
  const searches = () => seen.filter((r) => new URL(r.url).pathname === "/api/v2/search").map((r) => new URL(r.url).searchParams);

  it("worked example D: 3 alternatives from tier 1, one search", async () => {
    const res = await call("/api/alternatives/3017624010701");
    expect(res.status).toBe(200);
    const body = (await res.json()) as AlternativesResponse;
    expect(body).toMatchObject({ status: "ok", category: "en:cocoa-and-hazelnuts-spreads", basis: "world", originalScore: 35, amongHighest: false });
    expect(body.items.map((i) => i.code)).toEqual(["8052575090360", "8052575090384", "5410018797420"]);
    const s = searches();
    expect(s).toHaveLength(1);
    expect(s[0]!.get("categories_tags")).toBe("en:cocoa-and-hazelnuts-spreads");
    expect(s[0]!.get("countries_tags")).toBe("en:belgium");
    expect(s[0]!.get("sort_by")).toBeNull();
  });

  it("falls back to tier 2 (worldwide) and tier 3 (taxonomy parent + Belgium)", async () => {
    server.use(
      http.get(`${OFF}/api/v2/search`, ({ request }) => {
        const q = new URL(request.url).searchParams;
        const cat = q.get("categories_tags");
        const be = q.get("countries_tags") === "en:belgium";
        if (cat === "en:cocoa-and-hazelnuts-spreads" && be) return HttpResponse.json(v2([cand("1001", 50)]));
        if (cat === "en:cocoa-and-hazelnuts-spreads") return HttpResponse.json(v2([cand("1002", 60), cand("1001", 50)]));
        if (cat === "en:chocolate-spreads" && be) return HttpResponse.json(v2([cand("1003", 70), cand("1004", 36)]));
        return HttpResponse.json(v2([]));
      }),
      http.get(`${OFF}/api/v2/taxonomy`, () =>
        HttpResponse.json({ "en:cocoa-and-hazelnuts-spreads": { name: { en: "Cocoa and hazelnuts spreads" }, parents: ["en:chocolate-spreads", "en:hazelnut-spreads"] } }),
      ),
    );
    const body = (await (await call("/api/alternatives/3017624010701")).json()) as AlternativesResponse;
    expect(body.status).toBe("ok");
    expect(body.items.map((i) => [i.code, i.tier])).toEqual([["1001", 1], ["1002", 2], ["1003", 3]]);
    expect(searches()).toHaveLength(3);
  });

  it("applies the Nutri-Score guardrail at every tier and reports none_better", async () => {
    server.use(
      http.get(`${OFF}/api/v3.6/product/:file`, () => HttpResponse.json(nutellaWith({ nutriscore_grade: "b", nutrition_grades: "b" }))),
      http.get(`${OFF}/api/v2/search`, () => HttpResponse.json(v2([cand("2001", 80, { nutriscore_grade: "d" }), cand("2002", 75, { nutriscore_grade: "e" })]))),
      http.get(`${OFF}/api/v2/taxonomy`, () => HttpResponse.json({})),
    );
    const body = (await (await call("/api/alternatives/3017624010701")).json()) as AlternativesResponse;
    expect(body.status).toBe("none_better");
    expect(body.items).toEqual([]);
    expect(body.amongHighest).toBe(false); // higher scored products exist, removed by the guardrail
    expect(searches()).toHaveLength(2); // tier 3 skipped: no usable parent
  });

  it("P11: amongHighest only with 3 compared products and none higher", async () => {
    server.use(
      http.get(`${OFF}/api/v2/search`, () => HttpResponse.json(v2([cand("3001", 30), cand("3002", 35), cand("3003", 20)]))),
      http.get(`${OFF}/api/v2/taxonomy`, () => HttpResponse.json({})),
    );
    const body = (await (await call("/api/alternatives/3017624010701")).json()) as AlternativesResponse;
    expect(body).toMatchObject({ status: "none_better", amongHighest: true });
  });

  it("no_score: no search when the original has no Green-Score", async () => {
    server.use(http.get(`${OFF}/api/v3.6/product/:file`, () => HttpResponse.json(nutellaWith({ environmental_score_grade: "unknown", environmental_score_data: { status: "unknown" } }))));
    const body = (await (await call("/api/alternatives/3017624010701")).json()) as AlternativesResponse;
    expect(body).toMatchObject({ status: "no_score", items: [], originalScore: null });
    expect(searches()).toHaveLength(0);
  });

  it("no_category when only general or foreign tags remain", async () => {
    server.use(http.get(`${OFF}/api/v3.6/product/:file`, () => HttpResponse.json(nutellaWith({ categories_tags: ["en:breakfasts", "fr:pates-a-tartiner", "de:Other"] }))));
    const body = (await (await call("/api/alternatives/3017624010701")).json()) as AlternativesResponse;
    expect(body).toMatchObject({ status: "no_category", category: null });
    expect(searches()).toHaveLength(0);
  });

  it("404 when the original product is unknown", async () => {
    expect((await call("/api/alternatives/0000000000017")).status).toBe(404);
  });

  const legacyTag = () =>
    seen.filter((r) => new URL(r.url).pathname === "/cgi/search.pl").map((r) => new URL(r.url).searchParams);

  it("v2 HTML 503 falls back ONCE to the legacy tag search for the same tier", async () => {
    server.use(
      http.get(`${OFF}/api/v2/search`, () => loginRequiredHtml()),
      http.get(`${OFF}/cgi/search.pl`, () => HttpResponse.json(v2([cand("5001", 60), cand("5002", 50), cand("5003", 45)]))),
    );
    const res = await call("/api/alternatives/3017624010701");
    expect(res.status).toBe(200);
    const body = (await res.json()) as AlternativesResponse;
    expect(body.status).toBe("ok");
    expect(body.items.map((i) => i.code)).toEqual(["5001", "5002", "5003"]);
    expect(searches()).toHaveLength(1);
    const legacy = legacyTag();
    expect(legacy).toHaveLength(1);
    expect(Object.fromEntries(legacy[0]!)).toMatchObject({
      action: "process",
      json: "1",
      tagtype_0: "categories",
      tag_contains_0: "contains",
      tag_0: "cocoa-and-hazelnuts-spreads",
      tagtype_1: "countries",
      tag_contains_1: "contains",
      tag_1: "belgium",
      page_size: "24",
    });
    expect(legacy[0]!.get("search_terms")).toBeNull();
    expect(sleeps).toEqual([]);
  });

  it("the worldwide tier falls back without the country criterion", async () => {
    server.use(
      http.get(`${OFF}/api/v2/search`, ({ request }) =>
        new URL(request.url).searchParams.get("countries_tags") ? HttpResponse.json(v2([cand("6001", 50)])) : loginRequiredHtml(),
      ),
      http.get(`${OFF}/cgi/search.pl`, () => HttpResponse.json(v2([cand("6002", 60), cand("6003", 55)]))),
    );
    const body = (await (await call("/api/alternatives/3017624010701")).json()) as AlternativesResponse;
    expect(body.items.map((i) => [i.code, i.tier])).toEqual([["6001", 1], ["6002", 2], ["6003", 2]]);
    const legacy = legacyTag();
    expect(legacy).toHaveLength(1);
    expect(legacy[0]!.get("tagtype_1")).toBeNull();
  });

  it("GS-A16: v2 and legacy both HTML 503 on tier 1 gives 503 upstream_unavailable, no retries", async () => {
    server.use(
      http.get(`${OFF}/api/v2/search`, () => loginRequiredHtml()),
      http.get(`${OFF}/cgi/search.pl`, () => loginRequiredHtml()),
    );
    const res = await call("/api/alternatives/3017624010701");
    expect(res.status).toBe(503);
    expect(((await res.json()) as ApiErrorBody).error).toBe("upstream_unavailable");
    expect(searches()).toHaveLength(1);
    expect(legacyTag()).toHaveLength(1);
    expect(sleeps).toEqual([]);
  });

  it("no legacy fallback for a JSON 5xx (only for the HTML block)", async () => {
    server.use(http.get(`${OFF}/api/v2/search`, () => HttpResponse.json({}, { status: 502 })));
    expect((await call("/api/alternatives/3017624010701")).status).toBe(503);
    expect(searches()).toHaveLength(3);
    expect(legacyTag()).toHaveLength(0);
  });

  it("a failure after tier 1 returns what we have with a short cache", async () => {
    server.use(
      http.get(`${OFF}/api/v2/search`, ({ request }) =>
        new URL(request.url).searchParams.get("countries_tags") ? HttpResponse.json(v2([cand("4001", 50)])) : loginRequiredHtml(),
      ),
      http.get(`${OFF}/cgi/search.pl`, () => loginRequiredHtml()),
    );
    const res = await call("/api/alternatives/3017624010701");
    const body = (await res.json()) as AlternativesResponse;
    expect(body).toMatchObject({ status: "few" });
    expect(body.items.map((i) => i.code)).toEqual(["4001"]);
    expect(res.headers.get("Netlify-CDN-Cache-Control")).toBe("public, s-maxage=60");
  });

  it("reuses the cached product read", async () => {
    await call("/api/product/3017624010701");
    await call("/api/alternatives/3017624010701");
    expect(seen.filter((r) => r.url.includes("/api/v3.6/product/"))).toHaveLength(1);
  });
});

describe("OFF_MODE=fixtures", () => {
  it("serves docs/samples without any network call", async () => {
    process.env.OFF_MODE = "fixtures";
    expect((await call("/api/product/3017624010701")).status).toBe(200);
    expect((await call("/api/product/5400141101607")).status).toBe(200);
    expect((await call("/api/product/12345678")).status).toBe(404);
    expect((await call("/api/search?q=nutella")).status).toBe(200);
    const alt = (await (await call("/api/alternatives/3017624010701")).json()) as AlternativesResponse;
    expect(alt.items).toHaveLength(3);
    expect(seen).toHaveLength(0);
  });
});
