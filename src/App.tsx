/**
 * App shell and routes (owner: Kai). Routes: architecture section 3, ux-flows 2.1.
 * Shell on every view: skip link, header, offline banner, <main id="main">, toast slot, footer,
 * mobile dock, one global live region (from AnnouncerProvider).
 */
import { motion } from "motion/react";
import { useRef } from "react";
import { Route, Routes, useLocation } from "react-router";
import { copy } from "@/content/copy";
import { BottomDock, OfflineBanner, SiteHeader, SkipLink } from "@/components/layout/Shell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ButtonLink } from "@/components/ui/Button";
import { ToastViewport } from "@/lib/toast";
import { useViewHeading } from "@/lib/hooks";
import { HomePage } from "@/features/home/HomePage";
import { SearchPage } from "@/features/search/SearchPage";
import { ProductPage } from "@/features/product/ProductPage";
import { BasketPage } from "@/features/basket/BasketPage";
import { AboutPage } from "@/features/about/AboutPage";

function NotFoundPage() {
  const h1 = useRef<HTMLHeadingElement>(null);
  useViewHeading(h1, copy.pageTitle.notFound);
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="surface-card p-6 text-center">
        <h1 ref={h1} tabIndex={-1} data-view-heading className="text-title text-ink">
          {copy.notFoundPage.title}
        </h1>
        <p className="mt-2 text-body-sm text-ink">{copy.notFoundPage.body}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/">{copy.notFoundPage.backHome}</ButtonLink>
          <ButtonLink to="/basket" variant="secondary">
            {copy.notFoundPage.toBasket}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

export function App() {
  const location = useLocation();
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="app-bg" aria-hidden="true" />
      <SkipLink />
      <SiteHeader />
      <OfflineBanner />
      <main id="main" tabIndex={-1} data-focus-target className="flex-1 pb-[calc(var(--dock-h)+16px)] outline-none sm:pb-0">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/product/:code" element={<ProductPage />} />
            <Route path="/basket" element={<BasketPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </motion.div>
      </main>
      <ToastViewport />
      <SiteFooter />
      <BottomDock />
    </div>
  );
}
