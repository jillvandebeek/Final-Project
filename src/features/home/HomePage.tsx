/** Home (/): states H1, H2, S2, B3x, H3 (ux-flows 4.1). */
import { useRef } from "react";
import { Link, useLocation } from "react-router";
import { copy } from "@/content/copy";
import { EXAMPLE_PRODUCTS } from "@/config";
import { useBasket } from "@/features/basket/BasketProvider";
import { useViewHeading } from "@/lib/hooks";
import { DisclaimerBanner } from "@/components/layout/notices";
import { GradeChip } from "@/components/scores/badges";
import { BarcodeForm, NameSearchForm } from "./forms";

export interface HomeState {
  barcode?: string;
  focus?: "name" | "barcode";
}

export function HomePage() {
  const h1 = useRef<HTMLHeadingElement>(null);
  const location = useLocation();
  const state = (location.state ?? {}) as HomeState;
  const { count, result } = useBasket();
  useViewHeading(h1, copy.pageTitle.home);

  return (
    <div className="mx-auto max-w-[640px] px-4 py-6 md:px-6 md:py-10">
      <DisclaimerBanner />
      <h1 ref={h1} tabIndex={-1} data-view-heading className="text-display text-ink">
        {copy.home.title}
      </h1>
      <p className="mt-2 text-body text-ink-2">{copy.home.intro}</p>

      <div className="glass-card mt-6 space-y-6 p-4 md:p-5">
        <NameSearchForm autoFocus={state.focus === "name"} />
        <hr className="border-hairline" />
        <BarcodeForm key={state.barcode ?? ""} initialValue={state.barcode ?? ""} autoFocus={state.focus === "barcode"} />
      </div>

      <section aria-labelledby="examples-title" className="mt-8">
        <h2 id="examples-title" className="text-title-sm text-ink">
          {copy.home.examples.title}
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {EXAMPLE_PRODUCTS.map((p) => (
            <li key={p.code}>
              <Link
                to={`/product/${p.code}`}
                aria-label={copy.home.examples.itemAria(p.name)}
                className="inline-flex min-h-11 items-center rounded-full border border-border-strong bg-white/70 px-4 text-body-sm font-medium text-ink hover:bg-white"
              >
                {p.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {count > 0 && (
        <section aria-labelledby="teaser-title" className="surface-card mt-8 flex items-center gap-4 p-4">
          <GradeChip grade={result.grade} size="m" />
          <div className="flex-1">
            <h2 id="teaser-title" className="text-title-sm text-ink">
              {copy.home.basketTeaser.title}
            </h2>
            <p className="text-body-sm text-ink-2">{copy.home.basketTeaser.body(count, result.grade)}</p>
          </div>
          <Link to="/basket" className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-2">
            {copy.home.basketTeaser.link}
          </Link>
        </section>
      )}
    </div>
  );
}
