/**
 * Add to basket (M3) and the in basket stepper (M4) on the product view.
 * Click: label morphs to "Added" (aria-disabled, double taps ignored), after 900 ms the stepper
 * replaces it and receives focus. Announces through the global live region.
 */
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Product } from "@shared/model";
import { BASKET_MAX_ITEMS, type TopAlternative } from "@shared/domain/basket";
import { copy } from "@/content/copy";
import { useAnnounce } from "@/lib/announcer";
import { useBasket } from "@/features/basket/BasketProvider";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { QuantityStepper } from "@/components/ui/QuantityStepper";

export const ADDED_MS = 900;

export function useQuantityAnnouncer() {
  const announce = useAnnounce();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const basket = useBasket();
  const latest = useRef(basket);
  latest.current = basket;
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return (name: string, units: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const r = latest.current.result;
      announce(copy.live.quantityChanged(name, units, r.grade, r.score));
    }, 600);
  };
}

export function AddToBasket({ product, topAlternative }: { product: Product; topAlternative: TopAlternative }) {
    const basket = useBasket();
    const announce = useAnnounce();
    const announceQty = useQuantityAnnouncer();
    const item = basket.get(product.code);
    const [phase, setPhase] = useState<"idle" | "added">("idle");
    const [full, setFull] = useState(false);
    const stepperRef = useRef<HTMLDivElement>(null);
    const focusStepper = useRef(false);
    const name = product.name ?? copy.product.P14.unnamed;

    useEffect(() => {
      if (phase !== "added") return;
      const t = setTimeout(() => {
        focusStepper.current = true;
        setPhase("idle");
      }, ADDED_MS);
      return () => clearTimeout(t);
    }, [phase]);

    useEffect(() => {
      if (focusStepper.current && item && phase === "idle") {
        focusStepper.current = false;
        stepperRef.current?.focus();
      }
    });

    const add = () => {
      if (phase === "added") return;
      const status = basket.add(product, topAlternative);
      if (status === "full") {
        setFull(true);
        announce(copy.live.basketFull(BASKET_MAX_ITEMS));
        return;
      }
      navigator.vibrate?.(10);
      setPhase("added");
      announce(copy.live.added(name, basket.count + (status === "added" ? 1 : 0)));
    };

    const showStepper = item && phase === "idle";

    return (
      <div className="mt-5 min-h-[52px]">
        <AnimatePresence mode="popLayout" initial={false}>
          {showStepper ? (
            <motion.div
              key="stepper"
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="flex flex-wrap items-center gap-3"
            >
              <span className="text-body-sm font-semibold text-ink">{copy.product.basketAction.inBasket}</span>
              <QuantityStepper
                ref={stepperRef}
                name={name}
                units={item.units}
                onChange={(u) => {
                  basket.setUnits(product.code, u);
                  announceQty(name, u);
                }}
              />
              <Link to="/basket" className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-2">
                {copy.product.basketAction.viewBasket}
              </Link>
            </motion.div>
          ) : (
            <motion.div key="button" exit={{ opacity: 0, transition: { duration: 0.15 } }}>
              <Button className="h-[52px] w-full" aria-disabled={phase === "added" || undefined} onClick={add}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={phase}
                    className="inline-flex items-center gap-2"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.12 }}
                  >
                    <Icon name={phase === "added" ? "check" : "plus"} className="size-5" />
                    {phase === "added" ? copy.product.basketAction.added : copy.product.basketAction.add}
                  </motion.span>
                </AnimatePresence>
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        {full && <p className="mt-2 text-body-sm text-ink">{copy.basket.K14.full(BASKET_MAX_ITEMS)}</p>}
      </div>
    );
}
