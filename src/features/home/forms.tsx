/**
 * The two Home forms (orchestrator decision: separate name search and barcode lookup).
 * Name search: submit only, never per keystroke (GC-10, M8). Barcode: strip spaces, digits only,
 * 8 to 14 digits (GC-01, M7). Errors are linked with aria-describedby and focus stays in the field;
 * after a failed submit the field re-validates on every input.
 */
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { copy } from "@/content/copy";
import { cleanBarcode, normaliseQuery } from "@shared/validation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

const inputClass =
  "h-12 w-full rounded-md border border-border-strong bg-input px-4 text-body text-ink placeholder:text-ink-2 focus-visible:border-focus aria-[invalid=true]:border-2 aria-[invalid=true]:border-negative";

function FieldError({ id, message }: { id: string; message: string | null }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          id={id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mt-2 flex items-start gap-1.5 text-body-sm font-medium text-negative"
        >
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

export function NameSearchForm({
  initialQuery = "",
  autoFocus = false,
  onSameQuery,
  compact = false,
}: {
  initialQuery?: string;
  autoFocus?: boolean;
  /** Same query as the current results: no new request (M8). */
  onSameQuery?: () => void;
  compact?: boolean;
}) {
  const t = copy.home.nameSearch;
  const navigate = useNavigate();
  const [value, setValue] = useState(initialQuery);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;

  useEffect(() => setValue(initialQuery), [initialQuery]);
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = normaliseQuery(value);
    setTouched(true);
    if (q === null) {
      setError(copy.home.S2.tooShort);
      inputRef.current?.focus();
      return;
    }
    setError(null);
    if (onSameQuery && q === normaliseQuery(initialQuery)) {
      onSameQuery();
      return;
    }
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <form role="search" aria-label={t.formAria} onSubmit={submit} noValidate>
      <label htmlFor={`${id}-q`} className={cn("block text-caption text-ink", compact && "sr-only")}>
        {t.label}
      </label>
      <div className={cn("mt-1.5 flex flex-col gap-3", compact ? "sm:flex-row" : "md:flex-row")}>
        <div className="relative flex-1">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-2" />
          <input
            ref={inputRef}
            data-autofocus={autoFocus || undefined}
            id={`${id}-q`}
            type="search"
            name="q"
            value={value}
            placeholder={t.placeholder}
            autoComplete="off"
            enterKeyHint="search"
            aria-invalid={error ? true : undefined}
            aria-describedby={cn(compact ? "" : hintId, error ? errId : "") || undefined}
            className={cn(inputClass, "pl-11")}
            onChange={(e) => {
              setValue(e.target.value);
              if (touched && error) setError(normaliseQuery(e.target.value) === null ? copy.home.S2.tooShort : null);
            }}
          />
        </div>
        <Button type="submit" className="h-12 md:px-6">
          {t.submit}
        </Button>
      </div>
      {!compact && (
        <p id={hintId} className="mt-2 text-caption text-ink-2">
          {t.hint}
        </p>
      )}
      <FieldError id={errId} message={error} />
    </form>
  );
}

/** M7 rules; returns the error message or null. */
export function barcodeError(raw: string): string | null {
  const code = cleanBarcode(raw);
  if (code === "") return copy.home.B3x.empty;
  if (/\D/.test(code)) return copy.home.B3x.digitsOnly;
  if (code.length < 8 || code.length > 14) return copy.home.B3x.wrongLength(code.length);
  return null;
}

export function BarcodeForm({ initialValue = "", autoFocus = false }: { initialValue?: string; autoFocus?: boolean }) {
  const t = copy.home.barcode;
  const navigate = useNavigate();
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const hintId = `${id}-hint`;
  const countId = `${id}-count`;
  const errId = `${id}-err`;
  const digits = cleanBarcode(value).replace(/\D/g, "").length;

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const err = barcodeError(value);
    setError(err);
    if (err) {
      inputRef.current?.focus();
      return;
    }
    navigate(`/product/${cleanBarcode(value)}`);
  };

  return (
    <form onSubmit={submit} noValidate aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className="text-title-sm text-ink">
        {t.heading}
      </h2>
      <label htmlFor={`${id}-code`} className="mt-3 block text-caption text-ink">
        {t.label}
      </label>
      <div className="mt-1.5 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Icon name="barcode" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-2" />
          <input
            ref={inputRef}
            data-autofocus={autoFocus || undefined}
            id={`${id}-code`}
            type="text"
            name="barcode"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="search"
            value={value}
            placeholder={t.placeholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={cn(hintId, countId, error ? errId : "")}
            className={cn(inputClass, "pl-11 tabular-nums")}
            onChange={(e) => {
              setValue(e.target.value);
              if (touched && error) setError(barcodeError(e.target.value));
            }}
          />
        </div>
        <Button type="submit" variant="secondary" className="h-12 md:px-6">
          {t.submit}
        </Button>
      </div>
      <div className="mt-2 flex justify-between gap-3 text-caption text-ink-2">
        <p id={hintId}>{t.hint}</p>
        <p id={countId} aria-live="off" className="shrink-0 tabular-nums">
          {t.digitCount(digits)}
        </p>
      </div>
      <FieldError id={errId} message={error} />
    </form>
  );
}
