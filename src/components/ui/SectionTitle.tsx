import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The heading for a shopping section: a small label, a title, an optional intro and an action on the
 * right (it wraps under the title on narrow screens). Plain and fast: no scroll animation, so the
 * store never waits on it. The story pages keep the animated SectionHeader.
 */
export function SectionTitle({
  eyebrow,
  title,
  id,
  intro,
  actions,
  tone = "ink",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  /** id of the <h2>, for aria-labelledby on the section */
  id?: string;
  intro?: ReactNode;
  actions?: ReactNode;
  tone?: "ink" | "light";
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-5", tone === "light" ? "text-bone" : "text-ink", className)}>
      <div className="min-w-0 max-w-[44rem]">
        {eyebrow && <p className={cn("eyebrow mb-3", tone === "light" ? "text-mustard" : "text-ink-soft")}>{eyebrow}</p>}
        <h2 id={id} className="display-lg" style={{ ["--fs" as string]: "clamp(1.9rem, 3.2vw, 2.9rem)" }}>
          {title}
        </h2>
        {intro && <p className={cn("lead-sm mt-4 max-w-[52ch]", tone === "light" ? "text-bone/75" : "text-ink-soft")}>{intro}</p>}
      </div>
      {actions && <div className="shrink-0 pb-1.5">{actions}</div>}
    </header>
  );
}
