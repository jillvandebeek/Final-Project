import { copy } from "@/content/copy";

/** Attribution (ODbL, CC BY-SA) and the required disclaimers (docs/06). Wording is placeholder until Wren and Leonie sign off. */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border px-4 py-6 text-sm text-muted-foreground">
      <p>
        {copy.footer.attribution}{" "}
        <a className="underline" href="https://world.openfoodfacts.org" rel="noopener noreferrer" target="_blank">
          {copy.footer.attributionLinkLabel}
        </a>
      </p>
      <p className="mt-2">{copy.footer.greenScoreDisclaimer}</p>
      <p className="mt-2">{copy.footer.dataDisclaimer}</p>
    </footer>
  );
}
