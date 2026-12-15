/**
 * "Why this score" (GC-05, M2). Parts come from shared/domain/explanation.ts; every sentence comes
 * from copy.greenScore. Each part shows an icon shape plus a visible status word (never colour alone).
 * The open or closed choice is remembered for the session.
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState, type ReactNode } from "react";
import type { Product } from "@shared/model";
import { buildExplanation, type ExplanationPart, type Marker, type MissingDataKey } from "@shared/domain/explanation";
import { copy } from "@/content/copy";
import { KEYS } from "@/config";
import { displayScore, tagName } from "@/lib/format";
import { readItem, writeItem } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { GradeChip } from "@/components/scores/badges";
import { Icon, type IconName } from "@/components/ui/Icon";

const gs = copy.greenScore;

const MARKER_ICON: Record<Marker, { icon: IconName; color: string }> = {
  positive: { icon: "thumbsUp", color: "text-accent" },
  negative: { icon: "thumbsDown", color: "text-negative" },
  neutral: { icon: "equal", color: "text-ink-2" },
  unknown: { icon: "help", color: "text-ink-2" },
};

function signedValue(points: number | null, marker: Marker): ReactNode {
  if (points === null) return null;
  return (
    <span
      className={cn(
        "text-body-sm font-semibold tabular-nums",
        marker === "positive" ? "text-accent" : marker === "negative" ? "text-negative" : "text-ink-2",
      )}
    >
      {copy.format.signed(points)}
    </span>
  );
}

function materialsText(materials: { material: string | null; shape: string | null }[]): string {
  const parts = materials.map((m) => {
    const mat = m.material === null || m.material === "en:unknown" ? gs.packaging.unknownMaterial : tagName(m.material);
    return m.shape ? `${mat} ${tagName(m.shape)}` : mat;
  });
  return parts.length === 0 ? gs.packaging.unknownMaterial : copy.format.list(parts);
}

interface Row {
  key: string;
  title: string;
  marker: Marker | null;
  value: ReactNode;
  lines: string[];
  lead?: ReactNode;
  spoken?: string;
}

export function partToRow(part: ExplanationPart, packText: string): Row | null {
  switch (part.kind) {
    case "baseline":
      return {
        key: "baseline",
        title: gs.baseline.title,
        marker: part.marker,
        value: part.data ? <span className="text-body-sm font-semibold tabular-nums text-ink">{copy.format.scoreOutOf(part.data.score)}</span> : null,
        lead: part.data ? <GradeChip grade={part.data.grade} size="s" /> : undefined,
        lines: [
          part.data
            ? gs.baseline.text(part.data.category ?? gs.baseline.title, part.data.grade, part.data.score)
            : gs.baseline.missing,
        ],
      };
    case "co2Stage":
      return { key: "co2Stage", title: gs.co2.title, marker: null, value: null, lines: [gs.co2Stage.text(gs.co2Stage.stageNames[part.stage], part.share)] };
    case "labels": {
      const lines =
        part.marker === "unknown"
          ? [gs.labels.unknown]
          : part.points !== null && part.points > 0
            ? [gs.labels.positive(part.labels.map((l) => tagName(l, gs.labels.labelNames)), part.points)]
            : [gs.labels.neutral];
      if (part.missingData) lines.push(gs.labels.missingData);
      return { key: "labels", title: gs.labels.title, marker: part.marker, value: signedValue(part.points, part.marker), lines };
    }
    case "origins": {
      const v = part.points;
      const line = part.unknownOrigin
        ? v !== null && v < 0
          ? gs.origins.unknownPenalty(v)
          : gs.origins.unknownZero
        : v! > 0
          ? gs.origins.positive(v!, null, null)
          : v! < 0
            ? gs.origins.negative(v!)
            : gs.origins.neutral;
      return { key: "origins", title: gs.origins.title, marker: part.marker, value: signedValue(v, part.marker), lines: [line] };
    }
    case "packaging": {
      const v = part.points ?? 0;
      const mats = materialsText(part.materials);
      const lines = [
        part.marker === "unknown"
          ? gs.packaging.unknown(v)
          : part.marker === "positive"
            ? gs.packaging.positive(mats, v)
            : part.marker === "neutral"
              ? gs.packaging.neutral(mats, v)
              : gs.packaging.negative(mats, v),
      ];
      if (part.incomplete) lines.push(gs.packaging.incomplete);
      for (const shape of part.unknownMaterialShapes) lines.push(gs.packaging.materialOfShapeUnknown(tagName(shape)));
      return { key: "packaging", title: gs.packaging.title, marker: part.marker, value: signedValue(part.points, part.marker), lines };
    }
    case "threatenedSpecies": {
      const line =
        part.marker === "negative"
          ? gs.threatenedSpecies.negative(
              part.ingredient ? tagName(part.ingredient, gs.threatenedSpecies.ingredientNames) : "",
              part.points ?? 0,
            )
          : part.marker === "unknown"
            ? gs.threatenedSpecies.unknown
            : gs.threatenedSpecies.neutral;
      return {
        key: "species",
        title: gs.threatenedSpecies.title,
        marker: part.marker,
        value: signedValue(part.marker === "neutral" ? 0 : part.points, part.marker),
        lines: [line],
      };
    }
    case "total": {
      if (part.equation) {
        const p = { ...part.equation, total: part.score, grade: part.grade };
        const lines = [gs.total.equation(p)];
        if (part.equation.cap) lines.push(gs.total.capLine(part.equation.cap));
        return { key: "total", title: gs.total.title, marker: null, value: null, lines, spoken: gs.total.equationSpoken(p) };
      }
      return { key: "total", title: gs.total.title, marker: null, value: null, lines: [gs.total.noEquation(displayScore(part.score), part.grade)] };
    }
    case "co2": {
      const d = part.data;
      return {
        key: "co2",
        title: gs.co2.title,
        marker: null,
        value: null,
        lead: <Icon name="car" className="size-5 text-ink-2" />,
        lines: !d
          ? [gs.co2.missing]
          : d.perPackKg !== null && d.carKm !== null
            ? [gs.co2.perPack(d.perPackKg, packText, d.carKm), gs.co2.source]
            : [gs.co2.perKg(d.perKg), gs.co2.source],
      };
    }
  }
}

function MarkerBadge({ marker }: { marker: Marker }) {
  const m = MARKER_ICON[marker];
  return (
    <span className="inline-flex items-center gap-1 text-caption text-ink-2">
      <Icon name={m.icon} className={cn("size-4", m.color)} />
      {gs.markers[marker]}
    </span>
  );
}

export function WhyThisScore({ product }: { product: Product }) {
  const e = buildExplanation(product);
  const id = useId();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(() => readItem("session", KEYS.whyOpen) === "1");
  if (!e.hasScore) return null;

  const packText = product.quantityText ?? `${product.quantityGrams ?? ""} g`;
  const rows = e.parts.map((p) => partToRow(p, packText)).filter((r): r is Row => r !== null);

  const missingNames = e.missing.map((k: MissingDataKey) => gs.estimate.missingNames[k]);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    writeItem("session", KEYS.whyOpen, next ? "1" : "0");
  };

  return (
    <section aria-labelledby={`${id}-h`} className="mt-8">
      <h2 id={`${id}-h`} className="text-title text-ink">
        {gs.why.heading}
      </h2>
      <div className="surface-card mt-3 p-4 md:p-5">
        {e.estimated && <p className="mb-3 text-body-sm text-ink">{gs.estimate.line(missingNames)}</p>}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={toggle}
          className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md text-left text-body font-semibold text-accent"
        >
          {open ? gs.why.hide : gs.why.show}
          <motion.span animate={{ rotate: open && !reduce ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <Icon name="chevronDown" className="size-5" />
          </motion.span>
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.ul
              id={`${id}-panel`}
              aria-label={gs.why.regionAria}
              className="mt-2 divide-y divide-hairline"
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : 0.04 } } }}
            >
              {rows.map((r) => (
                <motion.li
                  key={r.key}
                  variants={{ hidden: { opacity: 0, y: reduce ? 0 : 6 }, show: { opacity: 1, y: 0 } }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className="grid grid-cols-[28px_1fr_auto] items-start gap-3 py-3"
                  data-testid={`part-${r.key}`}
                >
                  <span className="pt-0.5">
                    {r.lead ?? (r.marker ? <Icon name={MARKER_ICON[r.marker].icon} className={cn("size-5", MARKER_ICON[r.marker].color)} /> : null)}
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 text-body-sm font-semibold text-ink">
                      {r.title}
                      {r.marker && <MarkerBadge marker={r.marker} />}
                    </p>
                    {r.lines.map((line, i) =>
                      r.spoken && i === 0 ? (
                        <p key={i} className="text-body-sm text-ink tabular-nums">
                          <span aria-hidden="true">{line}</span>
                          <span className="sr-only">{r.spoken}</span>
                        </p>
                      ) : (
                        <p key={i} className={cn("text-body-sm", i === 0 ? "text-ink" : "text-caption text-ink-2")}>
                          {line}
                        </p>
                      ),
                    )}
                  </div>
                  <span className="text-right">{r.value}</span>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
