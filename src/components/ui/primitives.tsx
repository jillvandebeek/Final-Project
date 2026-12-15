/** Small presentational pieces (owner: Kai): Skeleton, Banner, Pill, ProductThumb. */
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton-pulse rounded-md bg-skeleton", className)} />;
}

export function Banner({
  tone = "info",
  children,
  className,
  icon,
}: {
  tone?: "info" | "warn";
  children: ReactNode;
  className?: string;
  icon?: "info" | "alert";
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-md border p-3 text-body-sm text-ink",
        tone === "info" ? "border-info-border bg-info" : "border-warn-border bg-warn",
        className,
      )}
    >
      <Icon name={icon ?? (tone === "info" ? "info" : "alert")} className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Pill({
  tone = "warn",
  children,
  className,
}: {
  tone?: "warn" | "accent";
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center gap-1 rounded-full px-2.5 text-caption font-semibold",
        tone === "warn" ? "border border-warn-border bg-warn text-ink" : "bg-accent-soft text-accent-strong",
        className,
      )}
    >
      {tone === "warn" && <Icon name="info" className="size-3.5" />}
      {children}
    </span>
  );
}

/** Product photo on a white tile with fixed size; decorative placeholder when missing or broken (P13). */
export function ProductThumb({
  src,
  alt,
  size,
  className,
  eager,
}: {
  src: string | null;
  alt: string;
  size: number;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const box = cn("grid shrink-0 place-items-center overflow-hidden rounded-sm border border-hairline bg-white", className);
  if (!src || failed) {
    return (
      <div className={cn(box, "bg-accent-soft")} style={{ width: size, height: size }} aria-hidden="true">
        <Icon name="image" className="size-1/3 text-ink-2" />
      </div>
    );
  }
  return (
    <div className={box} style={{ width: size, height: size }}>
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className="size-full object-contain"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
