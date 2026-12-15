/** About the scores (/about): copy.about.build(config). Anchors from ux-flows 2.1; A1 focuses the anchor target. */
import { useRef } from "react";
import { copy } from "@/content/copy";
import { ABOUT_CONFIG } from "@/config";
import { useViewHeading } from "@/lib/hooks";
import { useHashFocus } from "@/components/layout/Shell";

export function AboutPage() {
  const h1 = useRef<HTMLHeadingElement>(null);
  const a = copy.about;
  const sections = a.build(ABOUT_CONFIG);
  useViewHeading(h1, copy.pageTitle.about);
  useHashFocus(true);

  return (
    <div className="mx-auto max-w-[760px] px-4 py-6 md:px-6">
      <h1 ref={h1} tabIndex={-1} data-view-heading className="text-display text-ink">
        {a.title}
      </h1>
      <p className="mt-2 text-body text-ink-2">{a.intro}</p>
      <nav aria-label={a.tocAria} className="surface-card mt-6 p-4">
        <ul className="grid gap-1 sm:grid-cols-2">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="inline-flex min-h-11 items-center text-body-sm font-medium text-accent underline underline-offset-2">
                {s.heading}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {sections.map((s) => (
        <section key={s.id} aria-labelledby={s.id} className="mt-8">
          <h2 id={s.id} tabIndex={-1} className="text-title text-ink">
            {s.heading}
          </h2>
          <div className="surface-card mt-3 space-y-3 p-4 text-body-sm text-ink md:p-5">
            {s.blocks.map((block, i) => {
              if (block.type === "p") return <p key={i}>{block.text}</p>;
              if (block.type === "list")
                return (
                  <ul key={i} className="list-disc space-y-1 pl-5">
                    {block.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                );
              return (
                <table key={i} className="w-full border-collapse text-left">
                  <caption className="mb-2 text-left font-semibold">{block.caption}</caption>
                  <thead>
                    <tr>
                      {block.head.map((h) => (
                        <th key={h} scope="col" className="border-b border-hairline py-2 pr-3 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row) => (
                      <tr key={row.join("|")}>
                        {row.map((cell, ci) =>
                          ci === 0 ? (
                            <th key={ci} scope="row" className="border-b border-hairline py-2 pr-3 font-semibold">
                              {cell}
                            </th>
                          ) : (
                            <td key={ci} className="border-b border-hairline py-2 pr-3">
                              {cell}
                            </td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
