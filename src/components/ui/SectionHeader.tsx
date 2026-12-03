import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * One header pattern for every chapter and page section, so the rhythm between
 * eyebrow, title, intro and actions is identical everywhere.
 */
export function SectionHeader({
  eyebrow,
  title,
  intro,
  actions,
  align = "left",
  size = "xl",
  tone = "ink",
  className,
  titleClassName,
  introClassName,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  actions?: ReactNode;
  align?: "left" | "center";
  size?: "xxl" | "xl" | "lg";
  /** "light" for text on dark sections */
  tone?: "ink" | "light";
  className?: string;
  titleClassName?: string;
  introClassName?: string;
}) {
  const center = align === "center";
  return (
    <header
      className={cn(
        "flex flex-col",
        center ? "items-center text-center" : "items-start",
        tone === "light" ? "text-bone" : "text-ink",
        className
      )}
    >
      {eyebrow && (
        <p
          className={cn("eyebrow mb-6", tone === "light" ? "text-mustard" : "text-ink-soft")}
          data-reveal
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          size === "xxl" ? "display-xxl" : size === "xl" ? "display-xl" : "display-lg",
          center ? "max-w-[18ch]" : "max-w-[16ch]",
          titleClassName
        )}
        data-reveal="lines"
      >
        {title}
      </h2>
      {intro && (
        <div
          className={cn(
            "lead mt-8 max-w-[34ch]",
            tone === "light" ? "text-sky" : "text-ink-soft",
            introClassName
          )}
          data-reveal
          data-reveal-delay="0.12"
        >
          {intro}
        </div>
      )}
      {actions && (
        <div
          className={cn("mt-10 flex flex-wrap items-center gap-4", center && "justify-center")}
          data-reveal
          data-reveal-delay="0.2"
        >
          {actions}
        </div>
      )}
    </header>
  );
}
