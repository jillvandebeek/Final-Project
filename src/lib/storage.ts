/**
 * Safe Web Storage access (owner: Kai). Private mode or a full quota must never crash the app.
 * Keys in use: "greencart.basket.v1" (ADR 003), "gc.disclaimerSeen" (ux-flows 2.3),
 * session keys "gc.revealed", "gc.whyOpen", "gc.lastResult".
 */
type Area = "local" | "session";

function area(which: Area): Storage | null {
  try {
    return which === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readItem(which: Area, key: string): string | null {
  try {
    return area(which)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Returns false when the value could not be stored. */
export function writeItem(which: Area, key: string, value: string): boolean {
  try {
    const s = area(which);
    if (!s) return false;
    s.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeItem(which: Area, key: string): void {
  try {
    area(which)?.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** A JSON list of strings in sessionStorage (e.g. product codes whose score reveal already played). */
export function sessionSetHas(key: string, value: string): boolean {
  try {
    const list: unknown = JSON.parse(readItem("session", key) ?? "[]");
    return Array.isArray(list) && list.includes(value);
  } catch {
    return false;
  }
}

export function sessionSetAdd(key: string, value: string): void {
  try {
    const raw: unknown = JSON.parse(readItem("session", key) ?? "[]");
    const list = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
    if (!list.includes(value)) writeItem("session", key, JSON.stringify([...list, value].slice(-200)));
  } catch {
    writeItem("session", key, JSON.stringify([value]));
  }
}
