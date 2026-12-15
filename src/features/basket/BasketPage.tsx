/** Basket (/basket): states K1 to K13 (ux-flows 4.4), GC-07, GC-08, GC-09, GC-14, GC-15. */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import type { BasketItem, GreenGrade } from "@shared/model";
import { DEFAULT_ITEM_WEIGHT_GRAMS, topAlternativeFrom } from "@shared/domain/basket";
import { GREEN_GRADES } from "@shared/domain/grade";
import { copy } from "@/content/copy";
import { api } from "@/lib/api";
import { useAnnounce } from "@/lib/announcer";
import { useOnline, usePrevious, useViewHeading } from "@/lib/hooks";
import { useFetchProduct } from "@/lib/queries";
import { useToast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { ExperimentalNote, DisclaimerBanner } from "@/components/layout/notices";
import { GradeChip, GreenScoreBadge, ScoreRing } from "@/components/scores/badges";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { Icon } from "@/components/ui/Icon";
import { Banner, Pill, ProductThumb } from "@/components/ui/primitives";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { useQuantityAnnouncer } from "@/features/product/AddToBasket";
import { useBasket } from "./BasketProvider";

const b = copy.basket;
const nameOf = (i: BasketItem) => i.snapshot.name ?? copy.product.P14.unnamed;
const rank = (g: GreenGrade | null) => (g === null ? 99 : GREEN_GRADES.indexOf(g));

function Summary({ userActed }: { userActed: boolean }) {
  const { result } = useBasket();
  const reduce = useReducedMotion();
  const prevGrade = usePrevious(result.grade);
  const improved = userActed && prevGrade !== undefined && rank(result.grade) < rank(prevGrade);
  const s = b.summary;

  return (
    <section aria-labelledby="summary-h" className="glass-card p-4 md:p-5" data-testid="basket-summary">
      <h2 id="summary-h" className="sr-only">
        {s.label}
      </h2>
      <div className="flex items-center gap-4">
        <ScoreRing score={result.score} grade={result.grade}>
          <motion.span key={result.grade ?? "none"} animate={improved && !reduce ? { scale: [1, 1.06, 1] } : undefined} transition={{ duration: 0.4 }}>
            <GradeChip grade={result.grade} size="m" />
          </motion.span>
        </ScoreRing>
        <div className="min-w-0">
          <p className="text-title-sm text-ink">{s.label}</p>
          <p className="text-caption text-ink-2">{s.sublabel}</p>
          {result.score !== null && result.grade !== null ? (
            <>
              <p className="mt-1 text-title-sm text-ink tabular-nums" aria-hidden="true">
                <CountUp value={result.score} play={!reduce} from={result.score} format={copy.format.scoreOutOf} />
              </p>
              <p className="text-body-sm text-ink-2" aria-hidden="true">
                {s.gradeLine(result.grade)}
              </p>
              <span className="sr-only">{s.accessible(result.grade, result.score)}</span>
              {result.estimated && <Pill className="mt-1">{s.estimateTag}</Pill>}
            </>
          ) : (
            <p className="mt-1 text-body-sm font-semibold text-ink">{b.K6.title}</p>
          )}
        </div>
      </div>

      <p className="mt-3 text-caption text-ink-2">{s.notOfficial}</p>
      {result.score === null && <p className="mt-2 text-body-sm text-ink">{b.K6.reason}</p>}
      {result.estimated && result.score !== null && <p className="mt-1 text-caption text-ink-2">{s.estimateReason}</p>}

      <div className="mt-4">
        <p className="text-body-sm text-ink">{b.K7.coverage(result.coverage.scored, result.coverage.total)}</p>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-skeleton" aria-hidden="true">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-[480ms]"
            style={{ width: `${result.coverage.total ? (100 * result.coverage.scored) / result.coverage.total : 0}%` }}
          />
        </div>
        {result.lowCoverage && <p className="mt-1 text-body-sm text-ink">{b.K7.lowCoverage}</p>}
        {result.coverage.scored < result.coverage.total && result.coverage.scored > 0 && (
          <a href="#unscored" className="mt-1 inline-flex min-h-6 items-center text-body-sm font-medium text-accent underline underline-offset-2">
            {b.K7.firstUnscoredLink(result.coverage.total - result.coverage.scored)}
          </a>
        )}
        {result.usedDefaultWeight && <p className="mt-1 text-caption text-ink-2">{s.weightNote(DEFAULT_ITEM_WEIGHT_GRAMS)}</p>}
      </div>

      <div className="mt-4 border-t border-hairline pt-4">
        {result.co2Kg !== null && result.carKm !== null ? (
          <div className="flex items-start gap-3">
            <Icon name="car" className="mt-0.5 size-5 shrink-0 text-ink-2" />
            <div className="text-body-sm">
              <p className="font-semibold text-ink">{b.co2.total(result.co2Kg, result.carKm)}</p>
              {result.co2Coverage.withCo2 < result.co2Coverage.total && (
                <p className="text-ink-2">{b.co2.coverage(result.co2Coverage.withCo2, result.co2Coverage.total)}</p>
              )}
              {result.co2UsesDefaultWeight && <p className="text-ink-2">{b.co2.includesEstimatedWeights}</p>}
              <p className="text-caption text-ink-2">{b.co2.source}</p>
            </div>
          </div>
        ) : (
          <p className="text-body-sm text-ink-2">{b.co2.none}</p>
        )}
      </div>

      <Link to="/about#basket-method" className="mt-3 inline-flex min-h-11 items-center text-body-sm font-medium text-accent underline underline-offset-2">
        {s.howLink}
      </Link>
    </section>
  );
}

export function BasketPage() {
  const basket = useBasket();
  const { items, result } = basket;
  const h1 = useRef<HTMLHeadingElement>(null);
  const emptyH = useRef<HTMLHeadingElement>(null);
  const announce = useAnnounce();
  const toast = useToast();
  const fetchProduct = useFetchProduct();
  const online = useOnline();
  const location = useLocation();
  const announceQty = useQuantityAnnouncer();
  const [userActed, setUserActed] = useState(false);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [swapBusy, setSwapBusy] = useState(false);
  const [check, setCheck] = useState<{ done: number; total: number } | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [checkFailed, setCheckFailed] = useState(false);
  const focusAfter = useRef<string | null>(null);
  const reduce = useReducedMotion();
  const resultRef = useRef(result);
  resultRef.current = result;

  useViewHeading(h1, copy.pageTitle.basket);

  // Focus moves after the list re-rendered (remove, undo, swap).
  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    focusAfter.current = null;
    if (target === "#empty") emptyH.current?.focus();
    else document.querySelector<HTMLElement>(`[data-item-link="${target}"]`)?.focus();
  });

  useEffect(() => {
    if (!highlight) return;
    const t = setTimeout(() => setHighlight(null), 1200);
    return () => clearTimeout(t);
  }, [highlight]);

  useEffect(() => {
    if (location.hash === "#unscored") document.getElementById("unscored")?.focus();
  }, [location.hash]);

  const remove = (item: BasketItem, index: number) => {
    setUserActed(true);
    const previous = basket.remove(item.code);
    const rest = previous.filter((i) => i.code !== item.code);
    focusAfter.current = rest.length === 0 ? "#empty" : (rest[index] ?? rest[index - 1])!.code;
    announce(copy.live.removed(nameOf(item)));
    toast.show({
      message: copy.toast.removed(nameOf(item)),
      actions: [
        {
          label: copy.toast.undo,
          onClick: () => {
            basket.restore(previous);
            focusAfter.current = item.code;
            announce(copy.live.restored(nameOf(item)));
          },
        },
      ],
    });
  };

  const best = result.bestSwap;
  const bestItem = best ? items.find((i) => i.code === best.code) : undefined;

  const doBestSwap = async () => {
    if (!best || !bestItem || swapBusy) return;
    setSwapBusy(true);
    try {
      const { product } = await fetchProduct(best.alternativeCode);
      setUserActed(true);
      const units = bestItem.units;
      const altName = product.name ?? best.alternativeName ?? copy.product.P14.unnamed;
      const { merged, previous } = basket.swap(best.code, product);
      focusAfter.current = product.code;
      setHighlight(product.code);
      toast.show({
        message: merged ? copy.toast.merged(altName) : copy.toast.swapped(nameOf(bestItem), altName, units),
        actions: [
          {
            label: copy.toast.undo,
            onClick: () => {
              basket.restore(previous);
              focusAfter.current = bestItem.code;
              announce(copy.live.swapUndone);
            },
          },
        ],
      });
      setTimeout(() => {
        const r = resultRef.current;
        announce(copy.live.swapped(nameOf(bestItem), altName, units, r.grade, r.score));
      }, 0);
    } catch {
      setCheckFailed(true);
    } finally {
      setSwapBusy(false);
    }
  };

  // K10: user started check for alternatives of scored items without a stored top alternative.
  const toCheck = items.filter((i) => i.snapshot.greenGrade !== null && !i.snapshot.topAlternative && !checked.has(i.code));
  const anyAlternativeKnown = items.some((i) => i.snapshot.topAlternative);
  const runCheck = async () => {
    setCheckFailed(false);
    const list = toCheck;
    const done = new Set(checked);
    for (let n = 0; n < list.length; n++) {
      setCheck({ done: n + 1, total: list.length });
      const it = list[n]!;
      try {
        const r = await api.alternatives(it.code);
        const top = topAlternativeFrom(r.items);
        if (top) basket.setTopAlternative(it.code, top);
        done.add(it.code);
      } catch {
        setCheckFailed(true);
        break;
      }
    }
    setChecked(done);
    setCheck(null);
    setTimeout(() => {
      const r = resultRef.current;
      const bi = r.bestSwap ? items.find((i) => i.code === r.bestSwap!.code) : undefined;
      announce(r.bestSwap && bi ? copy.live.bestSwapFound(nameOf(bi), r.bestSwap.alternativeName ?? "") : copy.live.bestSwapNone);
    }, 0);
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1120px] px-4 py-6 md:px-6">
        <h1 ref={h1} tabIndex={-1} data-view-heading className="text-display text-ink">
          {b.heading}
        </h1>
        <div className="surface-card mx-auto mt-6 max-w-md p-6 text-center">
          <Icon name="basket" className="mx-auto size-10 text-ink-2" />
          <h2 ref={emptyH} tabIndex={-1} className="mt-2 text-title-sm text-ink">
            {b.K1.title}
          </h2>
          <p className="mt-1 text-body-sm text-ink">{b.K1.body}</p>
          <p className="mt-1 text-body-sm text-ink-2">{b.K1.how}</p>
          <ButtonLink to="/" state={{ focus: "name" }} className="mt-4">
            {b.K1.button}
          </ButtonLink>
        </div>
        {!basket.storageAvailable && <p className="mt-4 text-center text-body-sm text-ink-2">{b.K13.note}</p>}
      </div>
    );
  }

  const firstUnscored = items.find((i) => i.snapshot.greenGrade === null)?.code;

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-6 md:px-6">
      <DisclaimerBanner />
      <h1 ref={h1} tabIndex={-1} data-view-heading className="text-display text-ink">
        {b.heading}
      </h1>
      <ExperimentalNote className="mt-2" />
      {!online && (
        <Banner tone="warn" className="mt-3">
          {b.K12.banner}
        </Banner>
      )}
      {!basket.storageAvailable && (
        <Banner tone="warn" className="mt-3">
          {b.K13.note}
        </Banner>
      )}

      <div className="mt-4 lg:grid lg:grid-cols-12 lg:gap-6">
        <div className="space-y-4 lg:order-2 lg:col-span-5">
          <div className="space-y-4 lg:sticky lg:top-[calc(var(--header-h)+16px)]">
            <Summary userActed={userActed} />

            {result.biggestImpact && items.length > 1 && (
              <p className="px-1 text-body-sm text-ink-2">
                {b.biggestImpact(
                  nameOf(items.find((i) => i.code === result.biggestImpact!.code)!),
                  result.biggestImpact.co2Kg,
                  result.biggestImpact.share,
                )}
              </p>
            )}

            {best && bestItem && result.score !== null && result.grade !== null ? (
              <section aria-labelledby="swap-h" className="surface-card p-4" data-testid="best-swap">
                <h2 id="swap-h" className="text-title-sm text-ink">
                  {b.K9.title}
                </h2>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-body-sm font-semibold text-ink">
                  {nameOf(bestItem)}
                  <Icon name="arrowRight" className="size-4" />
                  {best.alternativeName ?? copy.product.P14.unnamed}
                  <GreenScoreBadge grade={best.alternativeGrade} size="compact" />
                </p>
                <p className="mt-1 text-body-sm text-ink">
                  {b.K9.text({
                    current: nameOf(bestItem),
                    alt: best.alternativeName ?? copy.product.P14.unnamed,
                    units: bestItem.units,
                    fromScore: result.score,
                    toScore: best.newScore,
                    fromGrade: result.grade,
                    toGrade: best.newGrade,
                  })}
                </p>
                {best.newScore - result.score > 0 && <Pill tone="accent" className="mt-2">{b.K9.chip(best.newScore - result.score)}</Pill>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    onClick={() => void doBestSwap()}
                    aria-disabled={swapBusy || undefined}
                    aria-label={b.K9.swapAria(nameOf(bestItem), best.alternativeName ?? "", bestItem.units)}
                  >
                    {b.K9.swap}
                  </Button>
                  <ButtonLink to={`/product/${best.alternativeCode}`} variant="secondary" className="text-center">
                    {b.K9.view(best.alternativeName ?? copy.product.P14.unnamed)}
                  </ButtonLink>
                </div>
              </section>
            ) : toCheck.length > 0 ? (
              <section className="surface-card p-4" aria-label={b.K9.title}>
                <Button variant="secondary" onClick={() => void runCheck()} disabled={!online || check !== null}>
                  {b.K10.button}
                </Button>
                {check && <p className="mt-2 text-body-sm text-ink-2">{b.K10.progress(check.done, check.total)}</p>}
                {!online && <p className="mt-2 text-body-sm text-ink-2">{b.K12.swapDisabled}</p>}
              </section>
            ) : anyAlternativeKnown || checked.size > 0 ? (
              <p className="px-1 text-body-sm text-ink-2">{b.K11.none}</p>
            ) : null}
            {checkFailed && <p className="px-1 text-body-sm text-ink">{copy.alternatives.P12.title}</p>}
          </div>
        </div>

        <section aria-labelledby="items-h" className="mt-6 lg:order-1 lg:col-span-7 lg:mt-0">
          <h2 id="items-h" className="text-title text-ink">
            {b.item.listHeading(items.length)}
          </h2>
          <ul className="mt-3 space-y-2">
            <AnimatePresence mode="popLayout" initial={false}>
              {items.map((item, index) => {
                const line = result.lines[index];
                const name = nameOf(item);
                const scored = item.snapshot.greenGrade !== null;
                return (
                  <motion.li
                    key={item.code}
                    layout={!reduce}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12, transition: { duration: 0.15 } }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className={cn("surface-card p-3", highlight === item.code && "outline-2 outline-accent")}
                    data-testid="basket-item"
                  >
                    <div className="flex gap-3">
                      <ProductThumb src={item.snapshot.image} alt="" size={48} />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/product/${item.code}`}
                          data-item-link={item.code}
                          id={item.code === firstUnscored ? "unscored" : undefined}
                          className="inline-flex min-h-6 items-center text-body font-semibold text-ink underline-offset-2 hover:underline"
                        >
                          {name}
                        </Link>
                        <p className="text-caption text-ink-2">
                          {copy.product.header.brandAndQuantity(item.snapshot.brand, item.snapshot.quantityGrams ? `${item.snapshot.quantityGrams} g` : null)}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <GreenScoreBadge grade={item.snapshot.greenGrade} size="compact" />
                          {!scored && <span className="text-caption text-ink">{b.item.notCounted}</span>}
                          {line?.weightEstimated && (
                            <Pill>
                              <Link to="/about#basket-method" aria-label={`${b.item.weightEstimated(DEFAULT_ITEM_WEIGHT_GRAMS)}. ${b.item.weightInfoAria}`}>
                                {b.item.weightEstimated(DEFAULT_ITEM_WEIGHT_GRAMS)}
                              </Link>
                            </Pill>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <QuantityStepper
                        name={name}
                        units={item.units}
                        onChange={(u) => {
                          setUserActed(true);
                          basket.setUnits(item.code, u);
                          announceQty(name, u);
                        }}
                      />
                      <Button variant="ghost" className="px-3" aria-label={b.item.removeAria(name)} onClick={() => remove(item, index)}>
                        <Icon name="trash" className="size-5" />
                        {b.item.remove}
                      </Button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </section>
      </div>
    </div>
  );
}
