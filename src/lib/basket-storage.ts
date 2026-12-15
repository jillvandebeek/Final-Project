/**
 * Safe read and write of the basket in localStorage (owner: Kai). ADR 003, backlog GC-07 c5 to c8.
 * Invalid JSON, an unknown version or a broken item never crash the app: the basket starts empty
 * (or keeps only the valid items) and wrong field types become null.
 */
import type { BasketItem, BasketSnapshot, GreenBasis, StoredBasket } from "@shared/model";
import { normaliseGreenGrade, normaliseNutriGrade } from "@shared/domain/grade";
import { BASKET_MAX_ITEMS, isValidUnits } from "@shared/domain/basket";
import { readItem, writeItem } from "./storage";

export const BASKET_STORAGE_KEY = "greencart.basket.v1";

type Json = Record<string, unknown>;

const isRecord = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const httpsImage = (v: unknown): string | null => {
  const t = text(v);
  return t !== null && t.startsWith("https://") ? t : null;
};

function readSnapshot(v: unknown): BasketSnapshot | null {
  if (!isRecord(v)) return null;
  const greenGrade = normaliseGreenGrade(v.greenGrade);
  const basis: GreenBasis | null = v.greenBasis === "be" || v.greenBasis === "world" ? v.greenBasis : null;
  const alt = isRecord(v.topAlternative) ? v.topAlternative : null;
  const altCode = alt ? text(alt.code) : null;
  const altScore = alt ? num(alt.greenScore) : null;
  return {
    name: text(v.name),
    brand: text(v.brand),
    image: httpsImage(v.image),
    quantityGrams: num(v.quantityGrams),
    greenGrade,
    greenScore: greenGrade === null ? null : num(v.greenScore),
    greenBasis: basis,
    greenEstimated: v.greenEstimated === true,
    nutriGrade: normaliseNutriGrade(v.nutriGrade).grade,
    co2PerKg: num(v.co2PerKg),
    topAlternative:
      alt && altCode !== null && /^\d{1,20}$/.test(altCode) && altScore !== null
        ? { code: altCode, name: text(alt.name), greenGrade: normaliseGreenGrade(alt.greenGrade), greenScore: altScore }
        : null,
  };
}

function readItemValue(v: unknown): BasketItem | null {
  if (!isRecord(v)) return null;
  const code = text(v.code);
  if (code === null || !/^\d{1,20}$/.test(code)) return null;
  if (typeof v.units !== "number" || !isValidUnits(v.units)) return null;
  const snapshot = readSnapshot(v.snapshot);
  if (!snapshot) return null;
  return { code, units: v.units, snapshotAt: text(v.snapshotAt) ?? new Date(0).toISOString(), snapshot };
}

/** Parse a stored value; anything unexpected gives an empty basket. */
export function parseBasket(raw: string | null): BasketItem[] {
  if (raw === null) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || data.version !== 1 || !Array.isArray(data.items)) return [];
    const seen = new Set<string>();
    const out: BasketItem[] = [];
    for (const entry of data.items) {
      const it = readItemValue(entry);
      if (it && !seen.has(it.code)) {
        seen.add(it.code);
        out.push(it);
      }
    }
    return out.slice(0, BASKET_MAX_ITEMS);
  } catch {
    return [];
  }
}

export function readBasket(): BasketItem[] {
  return parseBasket(readItem("local", BASKET_STORAGE_KEY));
}

/** false when localStorage is unavailable (K13: the basket then lives in memory for this session). */
export function writeBasket(items: readonly BasketItem[]): boolean {
  const body: StoredBasket = { version: 1, items: [...items] };
  return writeItem("local", BASKET_STORAGE_KEY, JSON.stringify(body));
}

/** Probe once at start up: can we write at all? */
export function storageWorks(): boolean {
  const ok = writeItem("local", "gc.probe", "1");
  try {
    window.localStorage.removeItem("gc.probe");
  } catch {
    /* ignore */
  }
  return ok;
}
