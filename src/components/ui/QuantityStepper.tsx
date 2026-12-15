/**
 * Quantity stepper (M4). Min 1, max 99. At 1, "Decrease" is aria-disabled but stays focusable so its
 * description ("Use Remove to take it out") can be read. Removal is never a side effect of decreasing.
 */
import { AnimatePresence, motion } from "motion/react";
import { forwardRef, useId, useRef } from "react";
import { copy } from "@/content/copy";
import { MAX_UNITS, MIN_UNITS } from "@shared/domain/basket";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

interface Props {
  name: string;
  units: number;
  onChange: (units: number) => void;
  /** Accessible group name; defaults to the basket stepper name. */
  groupLabel?: string;
  className?: string;
}

export const QuantityStepper = forwardRef<HTMLDivElement, Props>(function QuantityStepper(
  { name, units, onChange, groupLabel, className },
  ref,
) {
  const hintId = useId();
  const dir = useRef(0);
  const atMin = units <= MIN_UNITS;
  const atMax = units >= MAX_UNITS;
  const step = (delta: number) => {
    const next = units + delta;
    if (next < MIN_UNITS || next > MAX_UNITS) return;
    dir.current = delta;
    onChange(next);
  };
  const btn =
    "grid size-11 place-items-center rounded-full text-ink hover:bg-accent-soft aria-disabled:cursor-not-allowed aria-disabled:opacity-40";
  return (
    <div
      ref={ref}
      role="group"
      tabIndex={-1}
      data-focus-target
      aria-label={groupLabel ?? copy.product.basketAction.stepperAria(name)}
      /* Visible ring when focus lands on the group after "Add to basket" by keyboard (WCAG 2.4.7). Aria, 2026-12-15. */
      className={cn(
        "inline-flex h-11 items-center rounded-full border border-border-strong bg-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        className,
      )}
    >
      <button
        type="button"
        className={btn}
        aria-label={copy.basket.item.decreaseAria(name)}
        aria-disabled={atMin || undefined}
        aria-describedby={atMin ? hintId : undefined}
        onClick={() => step(-1)}
      >
        <Icon name="minus" className="size-5" />
      </button>
      <span className="relative grid min-w-8 place-items-center overflow-hidden text-body font-semibold tabular-nums" aria-live="off">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={units}
            initial={{ opacity: 0, y: dir.current > 0 ? 6 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: dir.current > 0 ? -6 : 6 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {units}
          </motion.span>
        </AnimatePresence>
      </span>
      <button
        type="button"
        className={btn}
        aria-label={copy.basket.item.increaseAria(name)}
        aria-disabled={atMax || undefined}
        onClick={() => step(1)}
      >
        <Icon name="plus" className="size-5" />
      </button>
      <span id={hintId} className="sr-only">
        {copy.basket.item.minReached}
      </span>
    </div>
  );
});
