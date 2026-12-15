/**
 * Buttons in shadcn/ui style (owner: Kai), restyled to GreenCart tokens (ui-visual-spec 7).
 * Press feedback scale 0.97 (M11); MotionConfig reducedMotion="user" turns the scale off.
 */
import { motion, type HTMLMotionProps } from "motion/react";
import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import { Link, type LinkProps } from "react-router";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 text-body font-semibold transition-colors duration-[120ms] select-none disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed";

const variants: Record<ButtonVariant, string> = {
  // Transparent border: invisible normally, drawn by forced colours mode so the button keeps its edge (WCAG 1.4.11). Aria, 2026-12-15.
  primary: "border border-transparent bg-accent text-on-accent hover:bg-accent-strong",
  secondary: "border border-border-strong bg-white/70 text-ink hover:bg-white",
  ghost: "text-accent hover:bg-accent-soft",
};

export function buttonClass(variant: ButtonVariant = "primary", className?: string): string {
  return cn(base, variants[variant], className);
}

type ButtonProps = Omit<HTMLMotionProps<"button">, "children"> & { variant?: ButtonVariant; children?: ReactNode };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", className, type = "button", ...props },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      whileTap={props.disabled || props["aria-disabled"] ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.12, ease: [0.2, 0, 0, 1] }}
      className={buttonClass(variant, className)}
      {...props}
    />
  );
});

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: LinkProps & { variant?: ButtonVariant; ref?: React.Ref<HTMLAnchorElement> }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}

/** External link that opens in a new tab with a visible hint (ux-flows 2.3). */
export function ExternalLink({
  children,
  className,
  hint,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { hint: string }) {
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      className={cn("inline-flex items-center gap-1 font-medium text-accent underline underline-offset-2", className)}
      {...props}
    >
      {children}
      <Icon name="external" className="size-4 shrink-0" />
      <span className="sr-only"> {hint}</span>
    </a>
  );
}
