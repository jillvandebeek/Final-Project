/**
 * Global footer on every view (ux-flows 2.3, ui-visual-spec 6.6, backlog GC-11): attribution with
 * licenses, the Green-Score disclaimer, crowdsourced data note, links to About. Solid surface, no blur.
 */
import { Link } from "react-router";
import { copy } from "@/content/copy";

export function SiteFooter() {
  const f = copy.footer;
  return (
    <footer className="mt-auto border-t border-hairline bg-surface px-4 pt-6 pb-[calc(var(--dock-h)+32px+env(safe-area-inset-bottom))] text-body-sm text-ink-2 sm:pb-6">
      <div className="mx-auto max-w-[1120px] space-y-2 md:px-2">
        <p>
          {f.attribution}{" "}
          <a className="font-medium text-accent underline underline-offset-2" href={f.attributionHref} rel="noopener noreferrer" target="_blank">
            {f.attributionLinkLabel}
            <span className="sr-only"> {copy.shell.opensInNewTab}</span>
          </a>
        </p>
        <p>{f.greenScoreDisclaimer}</p>
        <p>{f.dataDisclaimer}</p>
        <p>{f.notEndorsed}</p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <Link className="inline-flex min-h-6 items-center font-medium text-accent underline underline-offset-2" to="/about#green-score">
            {f.aboutScoresLink}
          </Link>
          <Link className="inline-flex min-h-6 items-center font-medium text-accent underline underline-offset-2" to="/about#data-and-licenses">
            {f.aboutDataLink}
          </Link>
        </p>
      </div>
    </footer>
  );
}
