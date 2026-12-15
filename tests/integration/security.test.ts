/**
 * Security tests for the OFF proxy (owner: Sam, security review 2026-12-15).
 * Every function input is validated, nothing from the client reaches an upstream host or path,
 * and error bodies never leak internal details. MSW stands in for Open Food Facts.
 */
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { handleApiRequest } from "../../server/router";
import { configureClient } from "../../server/off/client";
import { resetOffState } from "../../server/off/state";
import { safeImage } from "../../server/off/map";
import type { ApiErrorBody } from "../../shared/contracts";
import { server } from "../msw/server";
import { OFF } from "../msw/off-handlers";

const call = (path: string) => handleApiRequest(new Request(`http://localhost${path}`));
const seen: URL[] = [];
const record = ({ request }: { request: Request }) => {
  seen.push(new URL(request.url));
};

beforeEach(() => {
  resetOffState();
  seen.length = 0;
  configureClient({ sleep: async () => {}, random: () => 0, timeoutMs: 100 });
  server.events.on("request:start", record);
});
afterEach(() => {
  server.events.removeAllListeners();
});

describe("input validation: /api/product/:code and /api/alternatives/:code", () => {
  const bad = [
    "1234567", // 7 digits
    "123456789012345", // 15 digits
    "12ab5678",
    "%2e%2e%2f%2e%2e%2fcgi", // ../../cgi
    "3017624010701%2F..%2F..%2Fcgi", // encoded slash inside the segment
    "3017624010701%3Ffields%3Dall", // encoded ? inside the segment
    "%E0%A4%A", // malformed percent encoding
    "%00",
    "https:%2F%2Fevil.example",
    "%EF%BC%91%EF%BC%92%EF%BC%93%EF%BC%94%EF%BC%95%EF%BC%96%EF%BC%97%EF%BC%98", // full width digits
  ];
  for (const route of ["product", "alternatives"]) {
    for (const code of bad) {
      it(`${route}: rejects ${code} with 400 and makes no upstream call`, async () => {
        const res = await call(`/api/${route}/${code}`);
        expect(res.status).toBe(400);
        expect(((await res.json()) as ApiErrorBody).error).toBe("invalid_input");
        expect(res.headers.get("Cache-Control")).toBe("no-store");
        expect(seen).toHaveLength(0);
      });
    }
    it(`${route}: rejects an extra path segment`, async () => {
      const res = await call(`/api/${route}/3017624010701/extra`);
      expect(res.status).toBe(404);
      expect(seen).toHaveLength(0);
    });
  }
});

describe("input validation: /api/search?q=", () => {
  it("rejects a missing, too short or too long query without an upstream call", async () => {
    for (const q of ["", "?q=", "?q=a", "?q=%20%20b%20", `?q=${"x".repeat(101)}`]) {
      const res = await call(`/api/search${q}`);
      expect(res.status).toBe(400);
    }
    expect(seen).toHaveLength(0);
  });

  it("sends hostile query text only as the encoded search_terms value to the fixed host", async () => {
    server.use(http.get(`${OFF}/cgi/search.pl`, () => HttpResponse.json({ count: 0, products: [] })));
    const q = "https://evil.example/x?a=1&fields=all#frag";
    const res = await call(`/api/search?q=${encodeURIComponent(q)}&page_size=1000&fields=all`);
    expect(res.status).toBe(200);
    expect(seen).toHaveLength(1);
    const u = seen[0]!;
    expect(u.origin).toBe("https://world.openfoodfacts.org");
    expect(u.pathname).toBe("/cgi/search.pl");
    expect(u.searchParams.get("search_terms")).toBe(q);
    expect(u.searchParams.getAll("fields")).toHaveLength(1);
    expect(u.searchParams.get("fields")).not.toBe("all");
    expect(u.searchParams.get("page_size")).not.toBe("1000");
    expect(u.hash).toBe("");
  });
});

describe("upstream failures do not leak internals", () => {
  it("returns a generic message for a network error", async () => {
    server.use(http.get(`${OFF}/api/v3.6/product/:code`, () => HttpResponse.error()));
    const res = await call("/api/product/3017624010701");
    expect(res.status).toBe(503);
    const body = (await res.json()) as ApiErrorBody;
    expect(body.error).toBe("upstream_unavailable");
    expect(body.message).toBe("Product data is temporarily unavailable");
    expect(res.headers.get("Netlify-CDN-Cache-Control")).toBeNull();
  });

  it("returns a generic message for the HTML 503 page", async () => {
    server.use(
      http.get(`${OFF}/api/v3.6/product/:code`, () =>
        new HttpResponse("<html>login required</html>", { status: 503, headers: { "content-type": "text/html" } }),
      ),
    );
    const body = (await (await call("/api/product/3017624010701")).json()) as ApiErrorBody;
    expect(body.message).not.toMatch(/OFF|503|HTML|JSON/);
  });
});

describe("safeImage allow list (matches the CSP img-src)", () => {
  it("accepts only https images on images. and static.openfoodfacts.org", () => {
    expect(safeImage("https://images.openfoodfacts.org/images/products/301/762/401/0701/front_en.jpg")).not.toBeNull();
    expect(safeImage("https://static.openfoodfacts.org/images/attributes/dist/nutriscore-a.svg")).not.toBeNull();
    for (const bad of [
      "javascript:alert(1)",
      "data:image/svg+xml,<svg onload=alert(1)>",
      "http://images.openfoodfacts.org/a.jpg",
      "https://world.pro.openfoodfacts.org/a.jpg",
      "https://images.openfoodfacts.org.evil.example/a.jpg",
      "https://user@images.openfoodfacts.org/a.jpg",
      "https://images.openfoodfacts.org:8443/a.jpg",
      "//images.openfoodfacts.org/a.jpg",
    ]) {
      expect(safeImage(bad)).toBeNull();
    }
  });
});
