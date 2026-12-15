/**
 * Disclaimers (owner: Kai): first visit banner (M12) and the inline experimental note that sits under
 * the Green-Score block and under the basket score (not dismissible). Wording: copy.disclaimer.
 */
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router";
import { copy } from "@/content/copy";
import { KEYS } from "@/config";
import { readItem, writeItem } from "@/lib/storage";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export function ExperimentalNote({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 text-caption text-ink-2", className)}>
      <Icon name="info" className="mt-0.5 size-4 shrink-0" />
      <span>
        {copy.disclaimer.inlineExperimental}{" "}
        <Link to="/about#green-score" className="font-medium text-accent underline underline-offset-2">
          {copy.disclaimer.inlineExperimentalLink}
        </Link>
      </span>
    </p>
  );
}

/** Non modal first visit banner. Dismissal stored as gc.disclaimerSeen = "1"; shows each visit without storage. */
export function DisclaimerBanner() {
  const [open, setOpen] = useState(() => readItem("local", KEYS.disclaimerSeen) !== "1");
  const d = copy.disclaimer.banner;
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.section
          aria-label={d.aria}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          className="mb-4 rounded-md border border-info-border bg-info p-3 text-body-sm text-ink"
        >
          <div className="flex items-start gap-3">
            <Icon name="info" className="mt-0.5 size-5 shrink-0" />
            <div className="flex-1">
              <h2 className="font-semibold">{d.title}</h2>
              <p className="mt-1">{d.body}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Button
                  variant="secondary"
                  className="min-h-11 px-4"
                  onClick={() => {
                    writeItem("local", KEYS.disclaimerSeen, "1");
                    setOpen(false);
                    const h1 = document.querySelector<HTMLElement>("[data-view-heading]");
                    h1?.focus();
                  }}
                >
                  {d.dismiss}
                </Button>
                <Link to="/about#green-score" className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-2">
                  {d.learnMore}
                </Link>
              </div>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
