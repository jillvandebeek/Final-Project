/**
 * Global request states G1 to G4 plus timeout (ux-flows 4.6). Never shows raw errors or status codes.
 * G1 counts down from retryAfter (start and "ready" are announced, not every second).
 * G3 retries once automatically when the browser comes back online.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { copy } from "@/content/copy";
import { errorKind, retryAfterOf, type ErrorKind } from "@/lib/api";
import { useAnnounce } from "@/lib/announcer";
import { useCountdown } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export function ApiErrorState({
  error,
  onRetry,
  compact = false,
  unavailable,
  extra,
}: {
  error: unknown;
  onRetry: () => void;
  /** Inline version inside a section (P12). */
  compact?: boolean;
  /** Override for the unavailable state (R6 search, P12 alternatives). */
  unavailable?: { title: string; body?: string; action?: ReactNode };
  extra?: ReactNode;
}) {
  const kind: ErrorKind = errorKind(error);
  const announce = useAnnounce();
  const retryAfter = kind === "rate_limited" ? retryAfterOf(error) : null;
  const left = useCountdown(retryAfter, error);
  const started = useRef<unknown>(null);

  useEffect(() => {
    if (kind !== "rate_limited" || started.current === error) return;
    started.current = error;
    announce(copy.live.rateLimitedStart(retryAfter));
  }, [kind, error, retryAfter, announce]);

  const announcedReady = useRef(false);
  useEffect(() => {
    if (kind === "rate_limited" && retryAfter !== null && left === 0 && !announcedReady.current) {
      announcedReady.current = true;
      announce(copy.errors.G1.ready);
    }
  }, [kind, retryAfter, left, announce]);

  useEffect(() => {
    if (kind !== "offline") return;
    const once = () => onRetry();
    window.addEventListener("online", once, { once: true });
    return () => window.removeEventListener("online", once);
  }, [kind, onRetry]);

  let title: string;
  let body: string | undefined;
  let action: ReactNode = null;
  const retryLabel = copy.errors.G2.retry;
  const retryBtn = (disabled = false) => (
    <Button variant={compact ? "secondary" : "primary"} onClick={onRetry} disabled={disabled}>
      {retryLabel}
    </Button>
  );

  switch (kind) {
    case "rate_limited":
      title = copy.errors.G1.title;
      body =
        retryAfter === null
          ? copy.errors.G1.bodyNoTime
          : left !== null && left > 0
            ? copy.errors.G1.body(left)
            : copy.errors.G1.ready;
      action = retryBtn(left !== null && left > 0);
      break;
    case "offline":
      title = copy.errors.G3.banner;
      body = copy.errors.G3.inline;
      action = retryBtn();
      break;
    case "timeout":
      title = copy.errors.timeout.title;
      body = copy.errors.timeout.body;
      action = retryBtn();
      break;
    case "unavailable":
      title = unavailable?.title ?? copy.errors.G2.title;
      body = unavailable ? unavailable.body : copy.errors.G2.body;
      action = (
        <>
          {retryBtn()}
          {unavailable?.action}
        </>
      );
      break;
    default:
      title = copy.errors.G4.title;
      body = copy.errors.G4.body;
      action = (
        <>
          {retryBtn()}
          <ButtonLink to="/" variant="ghost">
            {copy.errors.G4.home}
          </ButtonLink>
        </>
      );
  }

  return (
    <div
      className={cn(
        compact ? "rounded-md border border-warn-border bg-warn p-4" : "surface-card mx-auto max-w-xl p-6 text-center",
      )}
      data-testid={`error-${kind}`}
    >
      {!compact && <Icon name="alert" className="mx-auto mb-2 size-10 text-ink-2" />}
      <p className={cn("font-semibold text-ink", compact ? "text-body" : "text-title-sm")}>{title}</p>
      {body && <p className="mt-1 text-body-sm text-ink-2">{body}</p>}
      {extra}
      <div className={cn("mt-4 flex flex-wrap gap-3", !compact && "justify-center")}>{action}</div>
    </div>
  );
}
