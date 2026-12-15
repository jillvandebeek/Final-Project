import { describe, expect, it } from "vitest";
import { MemoryCache } from "./cache";
import { TokenBucket } from "./throttle";

describe("MemoryCache", () => {
  it("serves fresh, then stale within 7 days, then nothing", () => {
    let t = 0;
    const c = new MemoryCache(() => t);
    c.set("k", 1, 1000);
    expect(c.get("k")?.fresh).toBe(true);
    t = 2000;
    expect(c.get("k")).toMatchObject({ value: 1, fresh: false });
    t = 1000 + 7 * 24 * 3_600_000 + 1;
    expect(c.get("k")).toBeUndefined();
  });
  it("is bounded to 500 entries, oldest dropped", () => {
    const c = new MemoryCache();
    for (let i = 0; i < 510; i++) c.set(`k${i}`, i, 1000);
    expect(c.size).toBe(500);
    expect(c.get("k0")).toBeUndefined();
    expect(c.get("k509")?.value).toBe(509);
  });
});

describe("TokenBucket", () => {
  it("allows the capacity, waits briefly, then refuses with retryAfter", async () => {
    let t = 0;
    const waits: number[] = [];
    const b = new TokenBucket(2, 12, () => t, async (ms) => { waits.push(ms); });
    expect(await b.take(2000)).toEqual({ ok: true });
    expect(await b.take(2000)).toEqual({ ok: true });
    // 12 per minute = one token per 5 s: too long to wait 2 s
    expect(await b.take(2000)).toEqual({ ok: false, retryAfterSec: 5 });
    t = 4000; // 0.8 token: 1 s to wait, allowed
    expect(await b.take(2000)).toEqual({ ok: true });
    expect(waits[0]).toBeCloseTo(1000);
  });
});
