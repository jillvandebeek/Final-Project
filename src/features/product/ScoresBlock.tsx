/**
 * Scores block (P4 to P7b) with the M1 score reveal: plays once per product per session, only when
 * the block is in view; the number counts up while the letter is visible from the start. Screen
 * readers get the final text in a visually hidden sibling. Reduced motion: final values at once.
 */
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@shared/model";
import { copy } from "@/content/copy";
import { KEYS } from "@/config";
import { displayScore } from "@/lib/format";
import { sessionSetAdd, sessionSetHas } from "@/lib/storage";
import { GreenScoreBadge, NutriScoreBadge } from "@/components/scores/badges";
import { CountUp } from "@/components/ui/CountUp";
import { Pill } from "@/components/ui/primitives";
import { ExperimentalNote } from "@/components/layout/notices";

export function greenText(p: Product): string {
  const d = p.green.display;
  if (d.grade === null) return copy.product.scores.greenUnknownAccessible;
  if (d.score === null) return copy.product.scores.greenBadgeAlt(d.grade);
  return copy.product.scores.greenAccessible(d.grade, displayScore(d.score), p.green.estimated);
}

export function nutriLine(p: Product): string {
  const n = p.nutri;
  if (n.status === "known" && n.grade) return copy.nutriScore.gradeLine(n.grade, copy.nutriScore.gradeDescriptors[n.grade]);
  return n.status === "not-applicable" ? copy.nutriScore.notApplicableLine : copy.nutriScore.unknownLine;
}

export function ScoresBlock({ product }: { product: Product }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [alreadyRevealed] = useState(() => sessionSetHas(KEYS.revealed, product.code));
  const d = product.green.display;
  const known = d.grade !== null;
  const play = known && !alreadyRevealed && !reduce;
  const [landed, setLanded] = useState(!play);

  useEffect(() => {
    if (!inView || !known) return;
    sessionSetAdd(KEYS.revealed, product.code);
    if (!play) return;
    const t = setTimeout(() => setLanded(true), 500);
    return () => clearTimeout(t);
  }, [inView, known, play, product.code]);

  const fade = (delay: number) =>
    play ? { initial: { opacity: 0, scale: 0.96 }, animate: inView ? { opacity: 1, scale: 1 } : undefined, transition: { duration: 0.2, delay } } : {};

  return (
    <div ref={ref} className="mt-5">
      <div className="grid grid-cols-2 gap-3">
        <motion.div {...fade(0)} className="rounded-lg border border-hairline bg-white/70 p-3" data-testid="green-tile">
          <GreenScoreBadge grade={d.grade} decorative />
          <p className="mt-2 text-caption text-ink">{copy.product.scores.greenLabel}</p>
          {known ? (
            <>
              <p className="text-body-sm font-semibold text-ink" aria-hidden="true">
                {copy.product.scores.greenGradeLine(d.grade!)}
              </p>
              {d.score !== null && (
                <p className="text-body-sm text-ink-2 tabular-nums">
                  <CountUp value={displayScore(d.score)} play={play && inView} format={copy.format.scoreOutOf} />
                </p>
              )}
              <span className="sr-only">{greenText(product)}</span>
            </>
          ) : (
            <p className="text-body-sm font-semibold text-ink">{copy.product.scores.greenUnknownAccessible}</p>
          )}
        </motion.div>

        <motion.div {...fade(0.08)} className="rounded-lg border border-hairline bg-white/70 p-3" data-testid="nutri-tile">
          <NutriScoreBadge status={product.nutri.status} grade={product.nutri.grade} decorative />
          <p className="mt-2 text-caption text-ink">{copy.product.scores.nutriLabel}</p>
          <p className="text-body-sm font-semibold text-ink">{nutriLine(product)}</p>
        </motion.div>
      </div>

      {known && (
        <motion.p
          initial={play ? { opacity: 0 } : false}
          animate={{ opacity: landed ? 1 : 0 }}
          transition={{ duration: 0.2 }}
          className="mt-3 text-body-sm text-ink"
        >
          {copy.product.scores.greenSummary(d.grade!)}
        </motion.p>
      )}
      {known && product.green.estimated && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Pill>{copy.product.P5.tag}</Pill>
          <span className="text-caption text-ink-2">{copy.product.P5.line}</span>
        </div>
      )}
      <ExperimentalNote className="mt-3" />
    </div>
  );
}
