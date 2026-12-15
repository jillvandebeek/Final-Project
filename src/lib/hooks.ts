/** Small shared hooks (owner: Kai). */
import { useEffect, useRef, useState, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router";

/** navigator.onLine with online and offline events. */
export function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine !== false));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

/** true after `ms` while `active` stays true (slow loading lines, skeleton delay). */
export function useDelayedFlag(active: boolean, ms: number): boolean {
  const [flag, setFlag] = useState(false);
  useEffect(() => {
    if (!active) {
      setFlag(false);
      return;
    }
    const t = setTimeout(() => setFlag(true), ms);
    return () => clearTimeout(t);
  }, [active, ms]);
  return flag;
}

/** Seconds left, counting down once per second from `seconds` (G1). null input means unknown. */
export function useCountdown(seconds: number | null, resetKey: unknown): number | null {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    setLeft(seconds);
    if (seconds === null || seconds <= 0) return;
    const started = Date.now();
    const t = setInterval(() => {
      const rest = Math.max(0, seconds - Math.floor((Date.now() - started) / 1000));
      setLeft(rest);
      if (rest === 0) clearInterval(t);
    }, 1000);
    return () => clearInterval(t);
  }, [seconds, resetKey]);
  return left;
}

let firstView = true;

/**
 * Page title and focus management (ux-flows 7): on every route change the view h1 gets focus
 * (not on the very first page load, so the skip link stays first). When the same view swaps its
 * heading (loading to loaded), focus follows if it was on the old heading or got lost.
 */
export function useViewHeading(ref: RefObject<HTMLElement | null>, title: string, stateKey: string = ""): void {
  const location = useLocation();
  const navType = useNavigationType();

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    if (navType === "PUSH" || navType === "REPLACE") window.scrollTo?.(0, 0);
    if (firstView) {
      firstView = false;
      return;
    }
    if (location.hash) return; // the view focuses the anchor target itself
    ref.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  const prevKey = useRef(stateKey);
  useEffect(() => {
    if (prevKey.current === stateKey) return;
    prevKey.current = stateKey;
    const active = document.activeElement;
    if (!active || active === document.body || (active as HTMLElement).dataset?.viewHeading !== undefined) {
      ref.current?.focus({ preventScroll: true });
    }
  }, [stateKey, ref]);
}

/** For tests: make the next view behave like a route change. */
export function resetFirstViewForTests(value = true): void {
  firstView = value;
}

/** Previous value of a prop or state. */
export function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T | undefined>(undefined);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref.current;
}
