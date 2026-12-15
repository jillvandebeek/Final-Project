/** Contract tests for server/router.ts: validation and error model (shared/contracts.ts). */
import { describe, expect, it } from "vitest";
import { handleApiRequest } from "../../server/router";
import type { ApiErrorBody } from "../../shared/contracts";

const call = (path: string, init?: RequestInit) => handleApiRequest(new Request(`http://localhost${path}`, init));

describe("api router", () => {
  it("rejects an invalid barcode with 400 invalid_input", async () => {
    const res = await call("/api/product/12ab");
    expect(res.status).toBe(400);
    expect(((await res.json()) as ApiErrorBody).error).toBe("invalid_input");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("rejects a too short query with 400 invalid_input", async () => {
    const res = await call("/api/search?q=%20a");
    expect(res.status).toBe(400);
  });

  it("answers unknown routes with 404 not_found", async () => {
    const res = await call("/api/nope");
    expect(res.status).toBe(404);
    expect(((await res.json()) as ApiErrorBody).error).toBe("not_found");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("Netlify-CDN-Cache-Control")).toBeNull();
  });

  it("answers HEAD and returns JSON 405 for other methods", async () => {
    expect((await call("/api/product/12ab", { method: "HEAD" })).status).toBe(400);
    const res = await call("/api/search?q=ab", { method: "DELETE" });
    expect(res.status).toBe(405);
    expect(res.headers.get("Content-Type")).toContain("application/json");
  });

  it("only allows GET", async () => {
    const res = await call("/api/product/3017624010701", { method: "POST" });
    expect(res.status).toBe(405);
    expect(res.headers.get("Allow")).toBe("GET, HEAD");
  });

  it("also routes the raw function path", async () => {
    const res = await call("/.netlify/functions/api/product/12ab");
    expect(res.status).toBe(400);
  });
});
