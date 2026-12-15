/**
 * Basket state (owner: Kai). One hook over localStorage snapshots (ADR 003); scored in the browser
 * with shared/domain/basket.ts. Works offline. If storage is unavailable the basket lives in memory
 * for the session (K13). Other tabs stay in sync through the storage event.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { BasketItem, Product } from "@shared/model";
import {
  addToBasket,
  removeFromBasket,
  scoreBasket,
  setUnits as setUnitsOp,
  snapshotFromProduct,
  swapInBasket,
  updateTopAlternative,
  type AddResult,
  type BasketResult,
  type TopAlternative,
} from "@shared/domain/basket";
import { BASKET_STORAGE_KEY, readBasket, storageWorks, writeBasket } from "@/lib/basket-storage";

export interface BasketApi {
  items: BasketItem[];
  result: BasketResult;
  /** Distinct products (lines). */
  count: number;
  storageAvailable: boolean;
  has: (code: string) => boolean;
  get: (code: string) => BasketItem | undefined;
  add: (product: Product, topAlternative?: TopAlternative) => AddResult["status"];
  setUnits: (code: string, units: number) => void;
  /** Returns the basket before the change, for undo. */
  remove: (code: string) => BasketItem[];
  swap: (oldCode: string, product: Product, topAlternative?: TopAlternative) => { merged: boolean; previous: BasketItem[] };
  restore: (items: BasketItem[]) => void;
  setTopAlternative: (code: string, top: TopAlternative) => void;
}

const BasketContext = createContext<BasketApi | null>(null);

export function BasketProvider({ children, initialItems }: { children: ReactNode; initialItems?: BasketItem[] }) {
  const [items, setItems] = useState<BasketItem[]>(() => initialItems ?? readBasket());
  const [storageAvailable, setStorageAvailable] = useState(() => storageWorks());
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const skipWrite = useRef(true);

  useEffect(() => {
    if (skipWrite.current) {
      skipWrite.current = false;
      return;
    }
    setStorageAvailable(writeBasket(items));
  }, [items]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== BASKET_STORAGE_KEY) return;
      skipWrite.current = true;
      setItems(readBasket());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: BasketItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  const add = useCallback<BasketApi["add"]>(
    (product, topAlternative = null) => {
      const existing = itemsRef.current.find((i) => i.code === product.code);
      const top = topAlternative ?? existing?.snapshot.topAlternative ?? null;
      const r = addToBasket(itemsRef.current, product.code, snapshotFromProduct(product, top));
      if (r.status !== "full") commit(r.items);
      return r.status;
    },
    [commit],
  );

  const setUnits = useCallback<BasketApi["setUnits"]>(
    (code, units) => commit(setUnitsOp(itemsRef.current, code, units)),
    [commit],
  );

  const remove = useCallback<BasketApi["remove"]>(
    (code) => {
      const previous = itemsRef.current;
      commit(removeFromBasket(previous, code));
      return previous;
    },
    [commit],
  );

  const swap = useCallback<BasketApi["swap"]>(
    (oldCode, product, topAlternative = null) => {
      const previous = itemsRef.current;
      const r = swapInBasket(previous, oldCode, product.code, snapshotFromProduct(product, topAlternative));
      commit(r.items);
      return { merged: r.merged, previous };
    },
    [commit],
  );

  const restore = useCallback<BasketApi["restore"]>((next) => commit(next), [commit]);

  const setTopAlternative = useCallback<BasketApi["setTopAlternative"]>(
    (code, top) => commit(updateTopAlternative(itemsRef.current, code, top)),
    [commit],
  );

  const value = useMemo<BasketApi>(
    () => ({
      items,
      result: scoreBasket(items),
      count: items.length,
      storageAvailable,
      has: (code) => items.some((i) => i.code === code),
      get: (code) => items.find((i) => i.code === code),
      add,
      setUnits,
      remove,
      swap,
      restore,
      setTopAlternative,
    }),
    [items, storageAvailable, add, setUnits, remove, swap, restore, setTopAlternative],
  );

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export function useBasket(): BasketApi {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error("useBasket must be used inside <BasketProvider>");
  return ctx;
}
