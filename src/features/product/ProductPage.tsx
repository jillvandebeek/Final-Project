/** Product view (/product/:code): states P1 to P14 (ux-flows 4.3), GC-02 to GC-06. */
import { useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import type { Product } from "@shared/model";
import { isValidBarcode } from "@shared/validation";
import { topAlternativeFrom } from "@shared/domain/basket";
import { copy } from "@/content/copy";
import { useAnnounce } from "@/lib/announcer";
import { errorKind } from "@/lib/api";
import { useDelayedFlag, useViewHeading } from "@/lib/hooks";
import { useAlternatives, useProduct } from "@/lib/queries";
import { DisclaimerBanner } from "@/components/layout/notices";
import { ApiErrorState } from "@/components/states/ApiErrorState";
import { Button, ExternalLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Banner, ProductThumb, Skeleton } from "@/components/ui/primitives";
import { BarcodeForm } from "@/features/home/forms";
import { AddToBasket } from "./AddToBasket";
import { AlternativesSection, AlternativesTeaser } from "./Alternatives";
import { MissingGreenScore, NutriDetails } from "./NutriDetails";
import { greenText, ScoresBlock } from "./ScoresBlock";
import { WhyThisScore } from "./WhyThisScore";

const headingClass = "text-title text-ink";

/** GS1 check digit (for the P2 typo hint only; never blocks a lookup). */
export function gs1CheckDigitOk(code: string): boolean {
  if (!/^\d{8,14}$/.test(code)) return true;
  const digits = code.split("").map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

function Loaded({ product, headingRef, stale }: { product: Product; headingRef: React.RefObject<HTMLHeadingElement | null>; stale: boolean }) {
  const announce = useAnnounce();
  const name = product.name ?? copy.product.P14.unnamed;
  const hasScore = product.green.display.grade !== null;
  const alternatives = useAlternatives(product.code, hasScore);

  useEffect(() => {
    const nutri = product.nutri.status === "known" && product.nutri.grade
      ? copy.nutriScore.badgeAlt(product.nutri.grade)
      : product.nutri.status === "not-applicable"
        ? copy.nutriScore.notApplicableAlt
        : copy.nutriScore.unknownAlt;
    announce(copy.product.scores.liveSummary(name, greenText(product), nutri));
  }, [product, name, announce]);

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-6">
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-[calc(var(--header-h)+16px)]">
          <article className="glass-card p-4 md:p-5" aria-labelledby="product-title">
            <div className="flex justify-center">
              <ProductThumb
                src={product.image}
                alt={copy.product.header.imageAlt(name)}
                size={160}
                eager
                className="rounded-lg"
              />
            </div>
            {product.image && <p className="mt-1 text-center text-caption text-ink-2">{copy.product.header.imageCredit}</p>}
            <h1 ref={headingRef} id="product-title" tabIndex={-1} data-view-heading className={`mt-3 ${headingClass}`}>
              {name}
            </h1>
            <p className="text-body text-ink-2">{copy.product.header.brandAndQuantity(product.brand, product.quantityText)}</p>
            <p className="text-caption text-ink-2 tabular-nums">{copy.product.header.barcode(product.code)}</p>
            {stale && (
              <Banner tone="warn" className="mt-3">
                {copy.errors.G2.cachedNote}
              </Banner>
            )}
            <ScoresBlock product={product} />
            <AddToBasket product={product} topAlternative={topAlternativeFrom(alternatives.data?.items)} />
            {hasScore && <AlternativesTeaser query={alternatives} />}
          </article>
        </div>
      </div>
      <div className="lg:col-span-7">
        {hasScore ? <WhyThisScore product={product} /> : <MissingGreenScore product={product} />}
        <NutriDetails product={product} />
        <AlternativesSection product={product} query={alternatives} />
        <section aria-labelledby="source-h" className="mt-8">
          <h2 id="source-h" className="text-title-sm text-ink">
            {copy.product.dataSource.heading}
          </h2>
          <p className="mt-2">
            <ExternalLink href={product.offUrl} hint={copy.shell.opensInNewTab}>
              {copy.product.dataSource.offLink}
            </ExternalLink>
          </p>
          <p className="mt-1 text-body-sm text-ink-2">{copy.product.dataSource.note}</p>
        </section>
      </div>
    </div>
  );
}

function NotFound({ code, headingRef }: { code: string; headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  const navigate = useNavigate();
  const announce = useAnnounce();
  const p2 = copy.product.P2;
  useEffect(() => announce(p2.live), [announce, p2.live]);
  return (
    <div className="surface-card mx-auto max-w-xl p-6 text-center">
      <Icon name="help" className="mx-auto mb-2 size-10 text-ink-2" />
      <h1 ref={headingRef} tabIndex={-1} data-view-heading className={headingClass}>
        {p2.title}
      </h1>
      <p className="mt-2 text-body-sm text-ink">{p2.body(code)}</p>
      {!gs1CheckDigitOk(code) && <p className="mt-2 text-body-sm text-ink">{p2.checkDigitHint}</p>}
      <p className="mt-2 text-body-sm text-ink-2">{p2.nonFoodHint}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Button onClick={() => navigate("/", { state: { barcode: code, focus: "barcode" } })}>{p2.checkDigits}</Button>
        <Button variant="secondary" onClick={() => navigate("/", { state: { focus: "name" } })}>
          {p2.searchByName}
        </Button>
      </div>
      <p className="mt-4">
        <ExternalLink href={`https://world.openfoodfacts.org/product/${code}`} hint={copy.shell.opensInNewTab}>
          {p2.addLink}
        </ExternalLink>
      </p>
    </div>
  );
}

export function ProductPage() {
  const { code = "" } = useParams();
  const valid = isValidBarcode(code);
  const query = useProduct(code, valid);
  const h1 = useRef<HTMLHeadingElement>(null);
  const loading = valid && query.isPending;
  const showSkeleton = useDelayedFlag(loading, 150);
  const slow = useDelayedFlag(loading, 8000);
  const kind = query.isError ? errorKind(query.error) : null;
  const product = query.data?.product;

  const title = !valid
    ? copy.pageTitle.productNotFound
    : product
      ? copy.pageTitle.product(product.name ?? copy.product.P14.unnamed)
      : kind === "not_found"
        ? copy.pageTitle.productNotFound
        : copy.pageTitle.productLoading;
  useViewHeading(h1, title, `${code}:${query.status}`);

  let content: React.ReactNode;
  if (!valid) {
    content = (
      <div className="surface-card mx-auto max-w-xl p-6">
        <h1 ref={h1} tabIndex={-1} data-view-heading className={headingClass}>
          {copy.product.P3.title}
        </h1>
        <p className="mt-2 mb-4 text-body-sm text-ink">{copy.product.P3.body}</p>
        <BarcodeForm />
      </div>
    );
  } else if (product) {
    content = <Loaded product={product} headingRef={h1} stale={query.data!.meta.stale} />;
  } else if (kind === "not_found" || kind === "invalid") {
    content = <NotFound code={code} headingRef={h1} />;
  } else if (query.isError) {
    content = (
      <>
        <h1 ref={h1} tabIndex={-1} data-view-heading className="sr-only">
          {copy.product.P1.hiddenHeading(code)}
        </h1>
        <ApiErrorState error={query.error} onRetry={() => void query.refetch()} />
      </>
    );
  } else {
    content = (
      <div aria-busy="true">
        <h1 ref={h1} tabIndex={-1} data-view-heading className="sr-only">
          {copy.product.P1.hiddenHeading(code)}
        </h1>
        {showSkeleton && (
          <div className="glass-card max-w-xl p-4 md:p-5" aria-hidden="true">
            <Skeleton className="mx-auto size-40 rounded-lg" />
            <Skeleton className="mt-4 h-7 w-2/3" />
            <Skeleton className="mt-2 h-4 w-1/2" />
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Skeleton className="h-32 rounded-lg" />
              <Skeleton className="h-32 rounded-lg" />
            </div>
            <Skeleton className="mt-5 h-[52px]" />
          </div>
        )}
        {slow && <p className="mt-3 text-body-sm text-ink-2">{copy.product.P1.slow}</p>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-6 md:px-6">
      {(product || loading) && <DisclaimerBanner />}
      {content}
    </div>
  );
}
