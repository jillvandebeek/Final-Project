/**
 * Greener alternatives (GC-06, P8 to P12) and the N1 teaser under the add button.
 * Orchestrator decisions: fetched on product load, only for products with a Green-Score; no list for
 * unscored products (P10: factual "cannot compare" with the OFF link). Gain framing, never a cause;
 * Nutri-Score line uses Nora's neutral intents. Swap is offered only when the current product is in
 * the basket; it keeps the quantity and offers undo in a toast.
 */
import type { UseQueryResult } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { AlternativesResponse } from "@shared/contracts";
import type { Alternative, NutriGrade, Product } from "@shared/model";
import { BASKET_MAX_ITEMS, topAlternativeFrom } from "@shared/domain/basket";
import { MIN_GAIN_POINTS } from "@shared/domain/alternatives";
import { copy } from "@/content/copy";
import { useAnnounce } from "@/lib/announcer";
import { errorKind } from "@/lib/api";
import { useFetchProduct } from "@/lib/queries";
import { useToast } from "@/lib/toast";
import { useBasket } from "@/features/basket/BasketProvider";
import { GreenScoreBadge, NutriScoreBadge } from "@/components/scores/badges";
import { ApiErrorState } from "@/components/states/ApiErrorState";
import { Button, ButtonLink, ExternalLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Pill, ProductThumb, Skeleton } from "@/components/ui/primitives";

const alt = copy.alternatives;
/** Gap between the product summary announcement and the alternatives count. */
const SUMMARY_GAP_MS = 3000;

type AltQuery = UseQueryResult<AlternativesResponse, Error>;

export function scrollToAlternatives() {
  const h = document.getElementById("alternatives");
  h?.scrollIntoView({ behavior: "smooth", block: "start" });
  h?.focus({ preventScroll: true });
}

/** N1 teaser: reserved height while loading, collapses when nothing qualifies (Bram N1). */
export function AlternativesTeaser({ query }: { query: AltQuery }) {
  if (query.isPending) {
    return (
      <div className="mt-3 h-11" aria-hidden="true">
        <Skeleton className="h-5 w-4/5" />
      </div>
    );
  }
  const first = query.data?.items[0];
  if (!first || !first.green.grade) return null;
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 text-body-sm text-ink">
      <span>{copy.product.teaser.text(first.name ?? copy.search.R4.unnamed(first.code), first.green.grade)}</span>
      <a
        href="#alternatives"
        className="inline-flex min-h-11 items-center gap-1 font-medium text-accent underline underline-offset-2"
        onClick={(e) => {
          e.preventDefault();
          scrollToAlternatives();
        }}
      >
        {copy.product.teaser.link}
        <Icon name="arrowRight" className="size-4" />
      </a>
    </p>
  );
}

const GROUP_KEY: Record<string, "organic" | "fairTrade"> = { organic: "organic", "fair-trade": "fairTrade" };

function nutriLine(a: Alternative, current: Product): string {
  const cur = current.nutri.grade as NutriGrade;
  const g = a.nutri.grade as NutriGrade;
  switch (a.nutriComparison) {
    case "better":
      return alt.card.nutri.ALT_NS_BETTER(g, cur);
    case "one_lower":
      return alt.card.nutri.ALT_NS_ONE_LOWER(g, cur);
    case "same":
      return g ? alt.card.nutri.ALT_NS_SAME(g) : "";
    case "unknown":
      return alt.card.nutri.ALT_NS_UNKNOWN;
    case "not_applicable":
      return alt.card.nutri.ALT_NS_NOT_APPLICABLE;
    default:
      return alt.card.nutri.ALT_NS_NO_COMPARISON;
  }
}

function AlternativeCard({ a, product, index }: { a: Alternative; product: Product; index: number }) {
  const basket = useBasket();
  const announce = useAnnounce();
  const toast = useToast();
  const fetchProduct = useFetchProduct();
  const [state, setState] = useState<"idle" | "busy" | "swapped" | "done">("idle");
  const [failed, setFailed] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const name = a.name ?? copy.search.R4.unnamed(a.code);
  const currentName = product.name ?? copy.product.P14.unnamed;
  const currentItem = basket.get(product.code);
  const inBasketAlready = basket.has(a.code);
  const fromGrade = product.green.grade ?? product.green.display.grade;
  const groups = a.extraLabels.flatMap((g) => (GROUP_KEY[g] ? [alt.card.labelGroups[GROUP_KEY[g]]] : []));

  // "Swapped" turns into a "View basket" link after 2 s. The button it replaces may hold focus, so
  // focus moves to the link instead of falling back to <body> (WCAG 2.4.3, ux-flows D1a). Aria, 2026-12-15.
  const doneRef = useRef<HTMLAnchorElement>(null);
  const focusDone = useRef(false);
  useEffect(() => {
    if (state !== "swapped") return;
    const t = setTimeout(() => {
      focusDone.current = document.activeElement === btnRef.current;
      setState("done");
    }, 2000);
    return () => clearTimeout(t);
  }, [state]);
  useEffect(() => {
    if (state !== "done" || !focusDone.current) return;
    focusDone.current = false;
    doneRef.current?.focus();
  }, [state]);

  const load = async () => {
    setFailed(false);
    setState("busy");
    try {
      return (await fetchProduct(a.code)).product;
    } catch {
      setFailed(true);
      setState("idle");
      // The inline message appears away from the focused button, so it is also announced (WCAG 4.1.3). Aria, 2026-12-15.
      announce(alt.P12.title);
      return null;
    }
  };

  const onAdd = async () => {
    if (state === "busy") return;
    const full = await load();
    if (!full) return;
    const status = basket.add(full);
    setState("idle");
    if (status === "full") announce(copy.live.basketFull(BASKET_MAX_ITEMS));
    else announce(copy.live.added(name, basket.count + (status === "added" ? 1 : 0)));
  };

  const onSwap = async () => {
    if (!currentItem || state !== "idle") return;
    const units = currentItem.units;
    const full = await load();
    if (!full) return;
    const { merged, previous } = basket.swap(product.code, full);
    setState("swapped");
    btnRef.current?.focus();
    toast.show({
      message: merged ? copy.toast.merged(name) : copy.toast.swapped(currentName, name, units),
      actions: [
        {
          label: copy.toast.undo,
          onClick: () => {
            basket.restore(previous);
            announce(copy.live.swapUndone);
          },
        },
      ],
    });
    // Announce after the basket re-rendered, so the new basket score is included.
    setTimeout(() => {
      const r = basketRef.current.result;
      announce(copy.live.swapped(currentName, name, units, r.grade, r.score));
    }, 0);
  };
  const basketRef = useRef(basket);
  basketRef.current = basket;

  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30, delay: Math.min(index, 5) * 0.04 }}
      className="surface-card flex flex-col gap-3 p-4"
      data-testid="alternative-card"
    >
      <div className="flex gap-3">
        <ProductThumb src={a.image} alt="" size={64} />
        <div className="min-w-0">
          <h3 className="text-body font-semibold text-ink">{name}</h3>
          <p className="text-caption text-ink-2">{copy.product.header.brandAndQuantity(a.brand, a.quantityText)}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <GreenScoreBadge grade={a.green.grade} size="compact" />
        <NutriScoreBadge status={a.nutri.status} grade={a.nutri.grade} size="compact" />
        <Pill tone="accent">
          <span aria-hidden="true">{alt.card.gainChip(a.scoreGain)}</span>
          <span className="sr-only">{alt.card.gainAria(a.scoreGain)}</span>
        </Pill>
      </div>
      <div className="space-y-1 text-body-sm text-ink">
        {fromGrade && a.green.grade && (
          <p className="flex items-start gap-1.5">
            <Icon name="thumbsUp" className="mt-0.5 size-4 shrink-0 text-accent" />
            {alt.card.whatIsBetter({ gain: a.scoreGain, fromGrade, toGrade: a.green.grade, labelGroups: groups })}
          </p>
        )}
        {nutriLine(a, product) && <p className="text-ink-2">{nutriLine(a, product)}</p>}
        {a.tier === 2 && <p className="text-caption text-ink-2">{alt.card.flags.notConfirmedBelgium}</p>}
      </div>
      {failed && <p className="text-body-sm text-ink">{alt.P12.title}</p>}
      <div className="mt-auto flex flex-wrap gap-2">
        <ButtonLink to={`/product/${a.code}`} variant="secondary" aria-label={alt.card.viewAria(name)} className="flex-1 whitespace-nowrap">
          {alt.card.view}
        </ButtonLink>
        {state === "done" ? (
          <ButtonLink ref={doneRef} to="/basket" className="flex-1 whitespace-nowrap">
            {alt.card.viewBasket}
          </ButtonLink>
        ) : currentItem || state === "swapped" ? (
          <Button
            ref={btnRef}
            className="flex-1 whitespace-nowrap"
            aria-label={state === "swapped" ? undefined : alt.card.swapAria(currentName, name, currentItem?.units ?? 1)}
            aria-disabled={state !== "idle" || undefined}
            onClick={() => void onSwap()}
          >
            {state === "swapped" ? (
              <>
                <Icon name="check" className="size-5" />
                {alt.card.swapped}
              </>
            ) : (
              alt.card.swap
            )}
          </Button>
        ) : (
          <Button
            className="flex-1 whitespace-nowrap"
            aria-label={alt.card.addAria(name)}
            aria-disabled={state === "busy" || inBasketAlready || undefined}
            onClick={() => void (inBasketAlready ? undefined : onAdd())}
          >
            {inBasketAlready ? (
              <>
                <Icon name="check" className="size-5" />
                {copy.product.basketAction.inBasket}
              </>
            ) : (
              <>
                <Icon name="plus" className="size-5" />
                {alt.card.add}
              </>
            )}
          </Button>
        )}
      </div>
    </motion.li>
  );
}

function SectionMessage({ children, product, search = true }: { children: React.ReactNode; product?: Product; search?: boolean }) {
  return (
    <div className="surface-card space-y-3 p-4 text-body-sm text-ink md:p-5">
      {children}
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {product && (
          <ExternalLink href={product.offUrl} hint={copy.shell.opensInNewTab}>
            {alt.P10.offLink}
          </ExternalLink>
        )}
        {search && (
          <Link to="/" state={{ focus: "name" }} className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-2">
            {alt.P11.searchLink}
          </Link>
        )}
      </div>
    </div>
  );
}

export function AlternativesSection({ product, query }: { product: Product; query: AltQuery }) {
  const announce = useAnnounce();
  const sectionRef = useRef<HTMLElement>(null);
  const announced = useRef(false);
  const basket = useBasket();
  const hasScore = product.green.display.grade !== null;
  const data = query.data;

  // Announce the count once, when the loaded section is in view (ux-flows C3), and not within the
  // first seconds after load so it does not cut off the product summary announcement (C1).
  const mountedAt = useRef(Date.now());
  useEffect(() => {
    if (!data || announced.current || !sectionRef.current) return;
    if (data.items.length === 0) return;
    const el = sectionRef.current;
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting) && !announced.current) {
        announced.current = true;
        io.disconnect();
        const wait = Math.max(0, mountedAt.current + SUMMARY_GAP_MS - Date.now());
        timer = setTimeout(() => announce(copy.live.alternativesFound(data.items.length)), wait);
      }
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [data, announce]);

  // Keep the basket snapshot's top alternative in sync for the best swap (ADR 003).
  const top = topAlternativeFrom(data?.items);
  const item = basket.get(product.code);
  useEffect(() => {
    if (item && top && item.snapshot.topAlternative?.code !== top.code) basket.setTopAlternative(product.code, top);
  }, [item, top, basket, product.code]);

  let body: React.ReactNode;
  if (!hasScore) {
    body = (
      <SectionMessage product={product}>
        <p className="font-semibold">{alt.P10.cannotCompare}</p>
        <p className="text-ink-2">{alt.P10.nextStep}</p>
      </SectionMessage>
    );
  } else if (query.isPending) {
    body = (
      <ul aria-busy="true" className="grid gap-3 md:grid-cols-2">
        {[0, 1, 2].map((i) => (
          <li key={i} className="surface-card space-y-3 p-4" aria-hidden="true">
            <div className="flex gap-3">
              <Skeleton className="size-16 rounded-sm" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
            <Skeleton className="h-7 w-2/3" />
            <Skeleton className="h-11 w-full" />
          </li>
        ))}
      </ul>
    );
  } else if (query.isError) {
    const kind = errorKind(query.error);
    body = (
      <ApiErrorState
        compact
        error={query.error}
        onRetry={() => void query.refetch()}
        unavailable={kind === "unavailable" ? { title: alt.P12.title, body: alt.P12.unavailable } : undefined}
      />
    );
  } else if (data) {
    if (data.status === "no_score") {
      body = (
        <SectionMessage product={product}>
          <p className="font-semibold">{alt.P10.cannotCompare}</p>
          <p className="text-ink-2">{alt.P10.nextStep}</p>
        </SectionMessage>
      );
    } else if (data.status === "no_category") {
      body = (
        <SectionMessage>
          <p>{alt.P11.noCategory}</p>
        </SectionMessage>
      );
    } else if (data.items.length === 0) {
      const d = product.green.display;
      body = (
        <SectionMessage search>
          <p>
            {data.amongHighest && d.grade && data.originalScore !== null
              ? alt.P11.amongHighest(product.green.grade ?? d.grade, Math.round(Math.min(100, Math.max(0, data.originalScore))))
              : alt.P11.none(MIN_GAIN_POINTS)}
          </p>
        </SectionMessage>
      );
    } else {
      body = (
        <>
          <p className="text-body-sm text-ink">{alt.intro(MIN_GAIN_POINTS)}</p>
          <p className="mt-1 text-caption text-ink-2">
            {data.originalScore !== null && <>{alt.currentOnBasis(Math.round(data.originalScore))} </>}
            {alt.basisNote}
          </p>
          {data.status === "few" && <p className="mt-2 text-body-sm text-ink">{alt.P9.fewNote(data.items.length)}</p>}
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {data.items.map((a, i) => (
              <AlternativeCard key={a.code} a={a} product={product} index={i} />
            ))}
          </ul>
        </>
      );
    }
  }

  return (
    <section ref={sectionRef} aria-labelledby="alternatives" className="mt-8">
      <h2 id="alternatives" tabIndex={-1} className="text-title text-ink">
        {alt.heading}
      </h2>
      <div className="mt-3">{body}</div>
    </section>
  );
}
