import { Link, Route, Routes } from "react-router";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { copy } from "@/content/copy";

/**
 * App shell and routes (owner: Kai). Planned routes (docs/specs/architecture.md section 3):
 *   /                 search and barcode entry
 *   /search?q=        search results
 *   /product/:code    product, scores, explanation, alternatives
 *   /basket           basket with weighted score
 *   /about            about the scores, sources and license
 */
function HomePage() {
  return (
    <section aria-labelledby="home-title" className="mx-auto max-w-2xl px-4 py-12">
      <h1 id="home-title" className="text-3xl font-semibold">
        {copy.app.name}
      </h1>
      <p className="mt-2 text-muted-foreground">{copy.app.tagline}</p>
    </section>
  );
}

function NotFoundPage() {
  return (
    <section aria-labelledby="nf-title" className="mx-auto max-w-2xl px-4 py-12">
      <h1 id="nf-title" className="text-2xl font-semibold">
        {copy.notFoundPage.title}
      </h1>
      <Link className="mt-4 inline-block underline" to="/">
        {copy.notFoundPage.backHome}
      </Link>
    </section>
  );
}

export function App() {
  return (
    <div className="flex min-h-dvh flex-col">
      <main id="main" className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <SiteFooter />
    </div>
  );
}
