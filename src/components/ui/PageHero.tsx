import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Shared page opener: eyebrow, giant title, a line of story voice. */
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
  /** decorative layer on the right (see HeroCluster) */
  art?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className={cn("relative px-5 pb-16 pt-36 sm:px-10 sm:pb-20 sm:pt-44", className)}>
      <div className="relative mx-auto max-w-[1500px]">
        {art}
        <p className="eyebrow" data-reveal>
          {eyebrow}
        </p>
        <h1 className={cn("display-xxl mt-5", titleClassName)} data-reveal="chars">
          {title}
        </h1>
        {intro && (
          <p
            className="story-voice mt-8 max-w-2xl text-[clamp(1.5rem,2.4vw,2.1rem)] leading-snug"
            data-reveal
            data-reveal-delay="0.2"
          >
            {intro}
          </p>
        )}
        {children}
      </div>
    </header>
  );
}
