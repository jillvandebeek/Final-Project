/**
 * One toast at a time (ux-flows 2.4, M9). A new toast replaces the old one. The toast never takes
 * focus and is not a live region itself (callers announce through useAnnounce). Auto dismiss after
 * 8 s, paused while hovered or focused; Escape closes it when focus is inside.
 * Rendered by <ToastViewport/> right after <main>, so Tab reaches "Undo" before the footer.
 */
import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { copy } from "@/content/copy";
import { Icon } from "@/components/ui/Icon";

export interface ToastAction {
  label: string;
  /** Accessible name when the label alone is not specific enough. */
  ariaLabel?: string;
  onClick: () => void;
}

export interface ToastInput {
  message: string;
  actions?: ToastAction[];
}

interface ToastState extends ToastInput {
  id: number;
}

interface ToastApi {
  show: (t: ToastInput) => void;
  dismiss: () => void;
  current: ToastState | null;
}

const ToastContext = createContext<ToastApi>({ show: () => {}, dismiss: () => {}, current: null });

export const TOAST_MS = 8000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<ToastState | null>(null);
  const nextId = useRef(1);
  const show = useCallback((t: ToastInput) => setCurrent({ ...t, id: nextId.current++ }), []);
  const dismiss = useCallback(() => setCurrent(null), []);
  const value = useMemo(() => ({ show, dismiss, current }), [show, dismiss, current]);
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast(): Pick<ToastApi, "show" | "dismiss"> {
  const { show, dismiss } = useContext(ToastContext);
  return { show, dismiss };
}

export function ToastViewport() {
  const { current, dismiss } = useContext(ToastContext);
  const [paused, setPaused] = useState(false);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!current || paused) return;
    const t = setTimeout(dismiss, TOAST_MS);
    return () => clearTimeout(t);
  }, [current, paused, dismiss]);

  useEffect(() => setPaused(false), [current?.id]);

  const close = () => {
    const back = returnFocus.current;
    dismiss();
    if (back && document.contains(back)) back.focus();
  };

  /**
   * After an action (Undo) the toast unmounts with the focused button inside it. If the action did not
   * move focus itself, return it to where it came from, or to the view heading, so it is never lost to
   * <body> (WCAG 2.4.3). Runs after the caller's own focus effects. Aria, 2026-12-15.
   */
  const restoreFocusAfterAction = () => {
    const back = returnFocus.current;
    setTimeout(() => {
      const active = document.activeElement;
      if (active && active !== document.body && document.contains(active)) return;
      const target = back && document.contains(back) ? back : document.querySelector<HTMLElement>("[data-view-heading]");
      target?.focus();
    }, 50);
  };

  return (
    <section
      aria-label={current ? copy.toast.regionAria : undefined}
      className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 bottom-[calc(var(--dock-h)+12px+env(safe-area-inset-bottom))] sm:bottom-6"
    >
      <AnimatePresence>
        {current && (
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, transition: { duration: 0.15, ease: [0.4, 0, 1, 1] } }}
            className="glass-chrome pointer-events-auto flex w-full max-w-[420px] items-center gap-3 rounded-lg px-4 py-3"
            data-testid="toast"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                returnFocus.current = e.relatedTarget as HTMLElement | null;
              }
              setPaused(true);
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
            }}
          >
            <Icon name="check" className="size-5 shrink-0 text-accent" />
            <p className="flex-1 text-body-sm text-ink">{current.message}</p>
            {current.actions?.map((a) => (
              <button
                key={a.label}
                type="button"
                aria-label={a.ariaLabel}
                className="min-h-11 rounded-md px-2 text-body-sm font-semibold text-accent hover:bg-accent-soft"
                onClick={() => {
                  a.onClick();
                  dismiss();
                  restoreFocusAfterAction();
                }}
              >
                {a.label}
              </button>
            ))}
            <button
              type="button"
              aria-label={copy.toast.closeAria}
              className="grid size-11 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-accent-soft"
              onClick={close}
            >
              <Icon name="x" className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
