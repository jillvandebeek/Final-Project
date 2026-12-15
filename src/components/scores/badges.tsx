/**
 * Score badges (owner: Kai). Decisions: ui-visual-spec 3.2 and orchestrator.
 * - Product Green-Score and Nutri-Score: official Open Food Facts SVGs, never redrawn.
 * - Fixed box with object-fit: contain, so there is no layout shift whatever the artwork ratio.
 * - If the image fails: Green-Score falls back to our neutral GradeChip with the name written out;
 *   Nutri-Score falls back to plain text (nutrition-rules 3.1: no homemade Nutri-Score badge).
 * - GradeChip is GreenCart's own chip: basket score, category average and image fallback only.
 */
import { useState } from "react";
import type { GreenGrade, NutriGrade, ScoreStatus } from "@shared/model";
import { copy } from "@/content/copy";
import { BADGE_BASE } from "@/config";
import { cn } from "@/lib/utils";

const CHIP_FILL: Record<GreenGrade | "unknown", string> = {
  "a-plus": "bg-grade-a-plus text-white",
  a: "bg-grade-a text-white",
  b: "bg-grade-b text-ink",
  c: "bg-grade-c text-ink",
  d: "bg-grade-d text-ink",
  e: "bg-grade-e text-ink",
  f: "bg-grade-f text-white",
  unknown: "bg-grade-unknown text-ink",
};

const CHIP_SIZE = {
  s: "size-7 text-[15px]",
  m: "size-10 text-[20px]",
  l: "size-16 text-[32px]",
} as const;

/** Neutral grade chip (ui-visual-spec 3.3). aria-hidden: the visible label next to it carries the meaning. */
export function GradeChip({ grade, size = "m", className }: { grade: GreenGrade | null; size?: keyof typeof CHIP_SIZE; className?: string }) {
  const label = grade === null ? "?" : copy.format.gradeLabel(grade);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-sm font-bold ring-1 ring-inset ring-[rgb(19_37_29/0.25)]",
        CHIP_FILL[grade ?? "unknown"],
        CHIP_SIZE[size],
        grade === "a-plus" && size === "s" && "text-[13px]",
        className,
      )}
    >
      {label}
    </span>
  );
}

type BadgeSize = "tile" | "compact";
const BOX: Record<BadgeSize, { w: number; h: number }> = {
  tile: { w: 104, h: 56 },
  compact: { w: 52, h: 28 },
};

/**
 * Official Green-Score badge. `decorative` when a visible text label next to it says the same
 * (alt=""); otherwise the alt text names the grade.
 */
export function GreenScoreBadge({
  grade,
  size = "tile",
  decorative = false,
}: {
  grade: GreenGrade | null;
  size?: BadgeSize;
  decorative?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const box = BOX[size];
  const alt = grade === null ? copy.product.scores.greenUnknownAlt : copy.product.scores.greenBadgeAlt(grade);
  if (failed) {
    return (
      <span className="inline-flex items-center gap-1.5" style={{ minWidth: box.w, height: box.h }} data-testid="green-badge-fallback">
        <GradeChip grade={grade} size={size === "tile" ? "m" : "s"} />
        <span className={cn("text-caption text-ink", decorative && "sr-only")}>{alt}</span>
      </span>
    );
  }
  return (
    <img
      src={`${BADGE_BASE}/green-score-${grade ?? "unknown"}.svg`}
      alt={decorative ? "" : alt}
      width={box.w}
      height={box.h}
      className="shrink-0 object-contain object-left"
      style={{ width: box.w, height: box.h }}
      onError={() => setFailed(true)}
    />
  );
}

function nutriSlug(status: ScoreStatus, grade: NutriGrade | null): string {
  if (status === "known" && grade) return grade;
  return status === "not-applicable" ? "not-applicable" : "unknown";
}

export function nutriAlt(status: ScoreStatus, grade: NutriGrade | null): string {
  if (status === "known" && grade) return copy.nutriScore.badgeAlt(grade);
  return status === "not-applicable" ? copy.nutriScore.notApplicableAlt : copy.nutriScore.unknownAlt;
}

/** Official Nutri-Score transition badge (`-new-en`); unknown and n/a fall back to the older file names, then to text. */
export function NutriScoreBadge({
  status,
  grade,
  size = "tile",
  decorative = false,
}: {
  status: ScoreStatus;
  grade: NutriGrade | null;
  size?: BadgeSize;
  decorative?: boolean;
}) {
  const slug = nutriSlug(status, grade);
  const sources = [`${BADGE_BASE}/nutriscore-${slug}-new-en.svg`, ...(slug === "unknown" || slug === "not-applicable" ? [`${BADGE_BASE}/nutriscore-${slug}.svg`] : [])];
  const [attempt, setAttempt] = useState(0);
  const box = BOX[size];
  const alt = nutriAlt(status, grade);
  if (attempt >= sources.length) {
    return (
      <span
        className={cn("inline-flex items-center text-caption font-semibold text-ink", decorative && "sr-only")}
        style={decorative ? undefined : { minWidth: box.w, height: box.h }}
        data-testid="nutri-badge-fallback"
      >
        {alt}
      </span>
    );
  }
  return (
    <img
      src={sources[attempt]}
      alt={decorative ? "" : alt}
      width={box.w}
      height={box.h}
      className="shrink-0 object-contain object-left"
      style={{ width: box.w, height: box.h }}
      onError={() => setAttempt((a) => a + 1)}
    />
  );
}

/** Basket score ring (ui-visual-spec 6.4). Redundant graphic: number and letter are printed beside it. */
export function ScoreRing({ score, grade, children }: { score: number | null; grade: GreenGrade | null; children?: React.ReactNode }) {
  const r = 50;
  const c = 2 * Math.PI * r;
  const pct = score === null ? 0 : Math.min(100, Math.max(0, score)) / 100;
  return (
    <div className="relative size-[120px] shrink-0 md:size-[144px]">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true" focusable="false">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" stroke="var(--skeleton)" />
        {score !== null && (
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            stroke={`var(--grade-${grade ?? "unknown"})`}
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
            style={{ transition: "stroke-dashoffset 480ms cubic-bezier(0.65, 0, 0.35, 1)" }}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}
