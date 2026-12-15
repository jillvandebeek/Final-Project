/**
 * Nutri-Score details disclosure (GC-04, nutrition-rules 1.3 to 2.1) and the "What is missing" block
 * for products without a Green-Score (P6, P7b). Neutral wording only; unknown is never shown as bad.
 */
import { useId, useState } from "react";
import type { Product } from "@shared/model";
import { noGradeReasons } from "@shared/domain/explanation";
import { nutrientLevelRows, nutriNotes, nutriReason } from "@shared/domain/nutri";
import { copy } from "@/content/copy";
import { KEYS } from "@/config";
import { readItem, writeItem } from "@/lib/storage";
import { ExternalLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

const ns = copy.nutriScore;

export function NutriDetails({ product }: { product: Product }) {
  const id = useId();
  const [open, setOpen] = useState(() => readItem("session", KEYS.nutriOpen) === "1");
  const reason = nutriReason(product);
  const notes = nutriNotes(product);
  const levels = nutrientLevelRows(product);
  const grade = product.nutri.grade;

  return (
    <section aria-labelledby={`${id}-h`} className="mt-6">
      <h2 id={`${id}-h`} className="text-title-sm text-ink">
        {ns.label}
      </h2>
      <div className="surface-card mt-3 p-4 md:p-5">
        <p className="text-body-sm text-ink">{ns.what}</p>
        {reason && (
          <p className="mt-2 text-body-sm text-ink">
            {reason.id === "NS_MISSING_NUTRIENT" ? ns.reasons.NS_MISSING_NUTRIENT(reason.nutrient ?? "") : ns.reasons[reason.id]}
          </p>
        )}
        {product.nutri.status === "not-applicable" && <p className="mt-2 text-body-sm text-ink">{ns.notApplicable}</p>}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => {
            setOpen(!open);
            writeItem("session", KEYS.nutriOpen, open ? "0" : "1");
          }}
          className="mt-2 flex min-h-11 w-full items-center justify-between gap-2 rounded-md text-left text-body font-semibold text-accent"
        >
          {open ? ns.why.hide : ns.why.show}
          <Icon name="chevronDown" className={open ? "size-5 rotate-180" : "size-5"} />
        </button>
        <div id={`${id}-panel`} hidden={!open} className="mt-2 space-y-2 text-body-sm text-ink">
          {notes.map((n) => (
            <p key={n.id}>
              {n.id === "NS_NOTE_OLD_FORMULA" && n.packageGrade && grade
                ? ns.notes.NS_NOTE_OLD_FORMULA(n.packageGrade, grade)
                : n.id === "NS_NOTE_FIBRE"
                  ? ns.notes.NS_NOTE_FIBRE
                  : ns.notes.NS_NOTE_FVL_ESTIMATE}
            </p>
          ))}
          {levels.length > 0 && (
            <div>
              <h3 className="font-semibold">{ns.levels.heading}</h3>
              <ul className="mt-1 space-y-0.5">
                {levels.map((l) => (
                  <li key={l.nutrient}>
                    {ns.levels.row(ns.levels.nutrientNames[l.nutrient], ns.levels.levelNames[l.level] ?? l.level)}
                  </li>
                ))}
              </ul>
              <p className="text-caption text-ink-2">{ns.levels.source}</p>
            </div>
          )}
          <p>{ns.how}</p>
          <p>{ns.version}</p>
          <p>{ns.source}</p>
          <p className="text-caption text-ink-2">{ns.disclaimer}</p>
          {reason && (
            <ExternalLink href={product.offUrl} hint={copy.shell.opensInNewTab}>
              {ns.offLink}
            </ExternalLink>
          )}
        </div>
      </div>
    </section>
  );
}

/** P6 (and P7b when both scores are unknown): reasons from states_tags and a link to complete data. */
export function MissingGreenScore({ product }: { product: Product }) {
  const id = useId();
  const reasons = noGradeReasons(product);
  const both = product.nutri.status !== "known";
  const p6 = copy.product.P6;
  return (
    <section aria-labelledby={`${id}-h`} className="mt-8">
      <h2 id={`${id}-h`} className="text-title text-ink">
        {p6.heading}
      </h2>
      <div className="surface-card mt-3 space-y-2 p-4 text-body-sm text-ink md:p-5">
        <p className="font-semibold">{both ? copy.product.P7b.body : p6.intro}</p>
        <ul className="list-disc space-y-1 pl-5">
          {reasons.map((r) => (
            <li key={r}>{copy.greenScore.noGrade.reasons[r]}</li>
          ))}
        </ul>
        <p className="text-ink-2">{p6.offHint}</p>
        <ExternalLink href={product.offUrl} hint={copy.shell.opensInNewTab}>
          {both ? copy.product.P7b.offLink : p6.offLink}
        </ExternalLink>
        <p className="text-caption text-ink-2">{p6.basketNote}</p>
      </div>
    </section>
  );
}
