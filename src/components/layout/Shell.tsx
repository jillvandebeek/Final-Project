/**
 * App shell pieces (owner: Kai): skip link, header with desktop nav, mobile dock, offline banner.
 * ux-flows 2.2, ui-visual-spec 5.1. Header and dock text only in ink, ink-2 and accent.
 */
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { copy } from "@/content/copy";
import { useBasket } from "@/features/basket/BasketProvider";
import { useAnnounce } from "@/lib/announcer";
import { useOnline, usePrevious } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "@/components/ui/Icon";

export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only z-50 rounded-md bg-accent px-4 py-3 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      onClick={(e) => {
        const main = document.getElementById("main");
        if (main) {
          e.preventDefault();
          main.focus();
          main.scrollIntoView();
        }
      }}
    >
      {copy.shell.skipLink}
    </a>
  );
}

function CountBadge({ count }: { count: number }) {
  const reduce = useReducedMotion();
  const prev = usePrevious(count);
  const bump = !reduce && prev !== undefined && prev !== count;
  if (count === 0) return null;
  return (
    <motion.span
      key={count}
      aria-hidden="true"
      initial={bump ? { scale: 1 } : false}
      animate={bump ? { scale: [1, 1.15, 1] } : undefined}
      transition={{ duration: 0.25 }}
      className="inline-grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-caption font-semibold text-on-accent tabular-nums"
    >
      {count}
    </motion.span>
  );
}

/**
 * Visible label stays first in the accessible name ("Basket, 2 products"), so the name contains the
 * visible text (WCAG 2.5.3). The count badge is aria-hidden; the spoken count is visually hidden text.
 * Aria, 2026-12-15.
 */
function BasketCountText({ count }: { count: number }) {
  if (count === 0) return null;
  return <span className="sr-only">{copy.shell.basketNavCount(count)}</span>;
}

function BasketCount({ count }: { count: number }) {
  return (
    <>
      <CountBadge count={count} />
      <BasketCountText count={count} />
    </>
  );
}

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: "/", label: copy.shell.nav.search, icon: "search", end: true },
  { to: "/basket", label: copy.shell.nav.basket, icon: "basket" },
  { to: "/about", label: copy.shell.nav.about, icon: "info" },
];

export function SiteHeader() {
  const { count } = useBasket();
  return (
    <header data-shell="header" className="glass-chrome sticky top-0 z-30 border-x-0 border-t-0">
      <div className="mx-auto flex h-[var(--header-h)] max-w-[1120px] items-center justify-between gap-4 px-4 md:px-6">
        <Link to="/" aria-label={copy.shell.wordmarkAria} className="flex min-h-11 items-center rounded-md text-title-sm font-bold text-ink">
          {copy.app.name}
        </Link>
        <nav aria-label={copy.shell.navAria} className="hidden sm:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  end={n.end}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-11 items-center gap-2 rounded-full px-3 text-body-sm font-medium",
                      isActive ? "bg-accent-soft font-semibold text-ink" : "text-ink-2 hover:text-ink",
                    )
                  }
                >
                  {n.label}
                  {n.to === "/basket" && <BasketCount count={count} />}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <Link
          to="/basket"
          aria-label={copy.shell.basketNavAria(count)}
          className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full text-ink sm:hidden"
        >
          <Icon name="basket" className="size-6" />
          <CountBadge count={count} />
        </Link>
      </div>
    </header>
  );
}

export function BottomDock() {
  const { count } = useBasket();
  return (
    <nav
      data-shell="dock"
      aria-label={copy.shell.navAria}
      className="glass-chrome fixed inset-x-3 z-30 rounded-xl bottom-[calc(12px+env(safe-area-inset-bottom))] sm:hidden"
    >
      <ul className="grid h-[calc(var(--dock-h)-8px)] grid-cols-3 items-center px-2">
        {NAV.map((n) => (
          <li key={n.to} className="flex justify-center">
            <NavLink
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cn(
                  "relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 rounded-full px-3 text-caption",
                  isActive ? "bg-accent-soft font-semibold text-ink" : "text-ink-2",
                )
              }
            >
              <span className="relative">
                <Icon name={n.icon} className="size-6" />
                {n.to === "/basket" && (
                  <span className="absolute -top-2 -right-3">
                    <CountBadge count={count} />
                  </span>
                )}
              </span>
              {n.label}
              {n.to === "/basket" && <BasketCountText count={count} />}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** G3: banner under the header while offline; "Back online" is announced once. */
export function OfflineBanner() {
  const online = useOnline();
  const announce = useAnnounce();
  const was = useRef(online);
  useEffect(() => {
    if (was.current === online) return;
    was.current = online;
    announce(online ? copy.errors.G3.backOnline : copy.live.offline);
  }, [online, announce]);
  if (online) return null;
  return (
    <div className="border-b border-warn-border bg-warn px-4 py-2 text-center text-body-sm text-ink" data-testid="offline-banner">
      {copy.errors.G3.banner}
    </div>
  );
}

/** Scroll to the hash target and focus it (About anchors). */
export function useHashFocus(ready: boolean) {
  const { hash } = useLocation();
  useEffect(() => {
    if (!ready || !hash) return;
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (el) {
      el.scrollIntoView();
      el.focus({ preventScroll: true });
    }
  }, [hash, ready]);
}
