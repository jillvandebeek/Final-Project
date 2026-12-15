/**
 * In memory cache with TTL and stale on error (owner: Felix). ADR 002, architecture section 7.
 * One Map per warm function instance, bounded to MAX_ENTRIES (oldest dropped first).
 * Expired entries are kept up to STALE_KEEP_MS so a failed OFF call can serve the old value.
 */
export const HOUR_MS = 3_600_000;
export const TTL = {
  product: 24 * HOUR_MS,
  notFound: 3 * HOUR_MS,
  search: 24 * HOUR_MS,
  alternatives: 24 * HOUR_MS,
  taxonomy: 7 * 24 * HOUR_MS,
} as const;

const MAX_ENTRIES = 500;
const STALE_KEEP_MS = 7 * 24 * HOUR_MS;

export interface CacheHit<T> {
  value: T;
  /** ISO time the value was fetched from OFF. */
  fetchedAt: string;
  fresh: boolean;
}

interface Entry {
  value: unknown;
  fetchedAt: number;
  expiresAt: number;
}

export class MemoryCache {
  private map = new Map<string, Entry>();

  constructor(private now: () => number = Date.now) {}

  get<T>(key: string): CacheHit<T> | undefined {
    const e = this.map.get(key);
    if (!e) return undefined;
    const t = this.now();
    if (t > e.expiresAt + STALE_KEEP_MS) {
      this.map.delete(key);
      return undefined;
    }
    return { value: e.value as T, fetchedAt: new Date(e.fetchedAt).toISOString(), fresh: t <= e.expiresAt };
  }

  set<T>(key: string, value: T, ttlMs: number): string {
    const t = this.now();
    this.map.delete(key); // re insert so Map order stays oldest first
    this.map.set(key, { value, fetchedAt: t, expiresAt: t + ttlMs });
    while (this.map.size > MAX_ENTRIES) {
      const oldest = this.map.keys().next().value;
      if (oldest === undefined) break;
      this.map.delete(oldest);
    }
    return new Date(t).toISOString();
  }

  clear(): void {
    this.map.clear();
  }

  get size(): number {
    return this.map.size;
  }
}

/** Shared by all routes of the single function (product reads are reused by alternatives). */
export const offCache = new MemoryCache();
