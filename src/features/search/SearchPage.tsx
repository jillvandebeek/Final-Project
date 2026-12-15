/** Search results (/search?q=): states R1 to R7 (ux-flows 4.2), GC-10. */
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigationType, useSearchParams } from "react-router";
import type { ProductSummary } from "@shared/model";
import { normaliseQuery } from "@shared/validation";
import { copy } from "@/content/copy";
import { KEYS } from "@/config";
import { useAnnounce } from "@/lib/announcer";
import { errorKind } from "@/lib/api";
import { useDelayedFlag, useViewHeading } from "@/lib/hooks";
import { useSearch } from "@/lib/queries";
import { readItem, writeItem } from "@/lib/storage";
import { GreenScoreBadge, nutriAlt, NutriScoreBadge } from "@/components/scores/badges";
import { ApiErrorState } from "@/components/states/ApiErrorState";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Banner, ProductThumb, Skeleton } from "@/components/ui/primitives";
import { NameSearchForm } from "@/features/home/forms";

type Sort = "relevance" | "green";

function sortItems(items: ProductSummary[], sort: Sort): ProductSummary[] {
  if (sort === "relevance") return items;
  return items
    .map((it, i) => ({ it, i }))
    .sort((a, b) => {
      const sa = a.it.green.score;
      const sb = b.it.green.score;
      if (sa === null && sb === null) return a.i - b.i;
      if (sa === null) return 1;
      if (sb === null) return -1;
      return sb - sa || a.i - b.i;
    })
    .map((x) => x.it);
}

function ResultRow({ item, index, firstRef }: { item: ProductSummary; index: number; firstRef?: (el: HTMLAnchorElement | null) => void }) {
  const name = item.name ?? copy.search.R4.unnamed(item.code);
  const greenText = item.green.grade ? copy.product.scores.greenBadgeAlt(item.green.grade) : copy.search.R2.greenUnknown;
  const nutriText = nutriAlt(item.nutri.status, item.nutri.grade);
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30, delay: Math.min(index, 5) * 0.04 }}
    >
      <Link
        ref={firstRef}
        to={`/product/${item.code}`}
        data-code={item.code}
        aria-label={copy.search.R2.rowAria(name, item.brand, greenText, nutriText)}
        onClick={() => writeItem("session", KEYS.lastResult, item.code)}
        className="surface-card flex min-h-20 items-center gap-3 p-3 transition-transform duration-[120ms] hover:-translate-y-px"
      >
        <ProductThumb src={item.image} alt="" size={56} eager={index < 4} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-body font-semibold text-ink">{name}</p>
          <p className="text-caption text-ink-2">{copy.product.header.brandAndQuantity(item.brand, item.quantityText)}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <GreenScoreBadge grade={item.green.grade} size="compact" />
            <NutriScoreBadge status={item.nutri.status} grade={item.nutri.grade} size="compact" />
          </div>
        </div>
        <Icon name="arrowRight" className="size-5 shrink-0 text-ink-2" />
      </Link>
    </motion.li>
  );
}

export function SearchPage() {
  const [params] = useSearchParams();
  const raw = params.get("q") ?? "";
  const q = normaliseQuery(raw);
  const h1 = useRef<HTMLHeadingElement>(null);
  const announce = useAnnounce();
  const navType = useNavigationType();
  const query = useSearch(q);
  const [sort, setSort] = useState<Sort>("relevance");
  const loading = query.isPending && q !== null;
  const showSkeleton = useDelayedFlag(loading, 150);
  const longLoad = useDelayedFlag(loading, 1000);
  const slow = useDelayedFlag(loading, 8000);

  useViewHeading(h1, copy.pageTitle.search(q ?? raw));

  useEffect(() => {
    if (longLoad) announce(copy.search.R1.live);
  }, [longLoad, announce]);

  const data = query.data;
  useEffect(() => {
    if (!data) return;
    announce(data.items.length === 0 ? copy.search.R3.live(data.query) : copy.search.R2.live(data.items.length));
  }, [data, announce]);

  // Back from a product: focus the row that was opened (ux-flows 7).
  useEffect(() => {
    if (navType !== "POP" || !data) return;
    const code = readItem("session", KEYS.lastResult);
    const el = code ? document.querySelector<HTMLElement>(`a[data-code="${CSS.escape(code)}"]`) : null;
    el?.focus();
  }, [navType, data]);

  const items = useMemo(() => sortItems(data?.items ?? [], sort), [data, sort]);
  const unknownIsLast = sort === "green";

  return (
    <div className="mx-auto max-w-[760px] px-4 py-6 md:px-6">
      <NameSearchForm initialQuery={q ?? raw} compact onSameQuery={() => h1.current?.focus()} />
      <h1 ref={h1} tabIndex={-1} data-view-heading className="mt-6 text-title text-ink">
        {copy.search.heading(q ?? raw)}
      </h1>

      {q === null && <p className="mt-3 text-body-sm text-negative">{copy.home.S2.tooShort}</p>}

      {loading && (
        <div aria-busy="true" className="mt-4">
          {showSkeleton && (
            <ul className="space-y-2">
              {Array.from({ length: 6 }, (_, i) => (
                <li key={i} className="surface-card flex min-h-20 items-center gap-3 p-3" aria-hidden="true">
                  <Skeleton className="size-14 rounded-sm" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <div className="flex gap-2">
                      <Skeleton className="h-7 w-[52px]" />
                      <Skeleton className="h-7 w-[52px]" />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {slow && <p className="mt-3 text-body-sm text-ink-2">{copy.search.R1.slow}</p>}
        </div>
      )}

      {query.isError && (
        <div className="mt-4">
          {errorKind(query.error) === "unavailable" ? (
            <ApiErrorState
              error={query.error}
              onRetry={() => void query.refetch()}
              unavailable={{
                title: copy.search.R6.title,
                body: copy.search.R6.body,
                action: (
                  <ButtonLink to="/" state={{ focus: "barcode" }} variant="secondary">
                    {copy.search.R6.barcodeButton}
                  </ButtonLink>
                ),
              }}
            />
          ) : (
            <ApiErrorState error={query.error} onRetry={() => void query.refetch()} />
          )}
        </div>
      )}

      {data && data.meta.stale && (
        <Banner tone="warn" className="mt-4">
          {copy.search.R7.savedNote}
        </Banner>
      )}

      {data && data.items.length === 0 && (
        <div className="surface-card mt-4 p-5">
          <p className="text-title-sm text-ink">{copy.search.R3.title(data.query)}</p>
          <p className="mt-2 text-body-sm text-ink-2">{copy.search.R3.tipsIntro}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-body-sm text-ink">
            {copy.search.R3.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
          <ButtonLink to="/" state={{ focus: "barcode" }} variant="secondary" className="mt-4">
            {copy.search.R3.barcodeLink}
          </ButtonLink>
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-caption text-ink-2">{copy.search.R2.count(data.items.length, data.query)}</p>
            <label className="flex items-center gap-2 text-caption text-ink">
              {copy.search.R2.sortLabel}
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="min-h-11 rounded-md border border-border-strong bg-input px-3 text-body-sm text-ink"
              >
                <option value="relevance">{copy.search.R2.sortRelevance}</option>
                <option value="green">{copy.search.R2.sortGreenScore}</option>
              </select>
            </label>
          </div>
          {unknownIsLast && <p className="mt-1 text-caption text-ink-2">{copy.search.R2.sortNote}</p>}
          <ul className="mt-3 space-y-2">
            {items.map((item, i) => (
              <ResultRow key={item.code} item={item} index={i} />
            ))}
          </ul>
          <p className="mt-4 text-body-sm text-ink-2">{copy.search.R2.endHint}</p>
        </>
      )}
    </div>
  );
}
