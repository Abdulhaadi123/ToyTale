import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Shared page opener: eyebrow, big title, a line of story voice, and optional art.
 * Art sits in its own column (never behind the title), so nothing can collide.
 */
export function PageHero({
  eyebrow,
  title,
  intro,
  className,
  titleClassName,
  art,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  className?: string;
  titleClassName?: string;
  /** decorative column on the right from `lg` up (see HeroCluster) */
  art?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header
      className={cn(
        "relative pb-[var(--section-y-sm)] pt-[calc(var(--safe-top)+3.25rem)] sm:pt-[calc(var(--safe-top)+5.5rem)]",
        className
      )}
    >
      <div
        className={cn(
          "page-container grid items-center gap-x-16 gap-y-12",
          !!art && "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]"
        )}
      >
        <div className="min-w-0">
          <p className="eyebrow" data-reveal>
            {eyebrow}
          </p>
          <h1 className={cn("display-xxl mt-6", titleClassName)} data-reveal="chars">
            {title}
          </h1>
          {intro && (
            <p className="lead mt-8 max-w-[38ch]" data-reveal data-reveal-delay="0.2">
              {intro}
            </p>
          )}
          {children}
        </div>
        {art && <div className="hidden lg:block">{art}</div>}
      </div>
    </header>
  );
}
