/**
 * Token buckets that keep us below the OFF limits (owner: Felix).
 * docs/06: 15 product reads and 10 searches per minute per IP. docs/07 section 5: we use 12 and 8.
 * Taxonomy reads use the search bucket (architecture section 8).
 * A caller waits at most maxWaitMs for a token; otherwise it gets retryAfter seconds.
 * Tokens are reserved immediately (the count may go negative), so concurrent callers queue fairly.
 */
export type BucketKind = "product" | "search";

export type TakeResult = { ok: true } | { ok: false; retryAfterSec: number };

export class TokenBucket {
  private tokens: number;
  private last: number;
  private readonly perMs: number;

  constructor(
    private readonly capacity: number,
    perMinute: number,
    private readonly now: () => number = Date.now,
    private readonly sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
  ) {
    this.tokens = capacity;
    this.last = now();
    this.perMs = perMinute / 60_000;
  }

  private refill(): void {
    const t = this.now();
    this.tokens = Math.min(this.capacity, this.tokens + (t - this.last) * this.perMs);
    this.last = t;
  }

  async take(maxWaitMs: number): Promise<TakeResult> {
    this.refill();
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return { ok: true };
    }
    const waitMs = (1 - this.tokens) / this.perMs;
    if (waitMs > maxWaitMs) return { ok: false, retryAfterSec: Math.max(1, Math.ceil(waitMs / 1000)) };
    this.tokens -= 1; // reserve now
    await this.sleep(waitMs);
    return { ok: true };
  }
}

export const THROTTLE = { productPerMinute: 12, searchPerMinute: 8, maxWaitMs: 2_000 } as const;

let buckets: Record<BucketKind, TokenBucket> = createBuckets();

function createBuckets(): Record<BucketKind, TokenBucket> {
  return {
    product: new TokenBucket(THROTTLE.productPerMinute, THROTTLE.productPerMinute),
    search: new TokenBucket(THROTTLE.searchPerMinute, THROTTLE.searchPerMinute),
  };
}

export function takeToken(kind: BucketKind, maxWaitMs: number = THROTTLE.maxWaitMs): Promise<TakeResult> {
  return buckets[kind].take(maxWaitMs);
}

/** Tests only: fresh, full buckets (optionally custom ones). */
export function resetThrottle(custom?: Partial<Record<BucketKind, TokenBucket>>): void {
  buckets = { ...createBuckets(), ...custom };
}
