import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";

/** The compact heading at the top of listing and info pages: breadcrumbs, title, intro, optional art. */
export function PageIntro({
  title,
  eyebrow,
  intro,
  crumbs,
  art,
  tint,
  children,
  className,
}: {
  title: ReactNode;
  eyebrow?: string;
  intro?: ReactNode;
  crumbs?: Crumb[];
  art?: ReactNode;
  tint?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative overflow-hidden", className)} style={{ backgroundColor: tint ?? "var(--color-paper-deep)" }}>
      <div className="page-container grid items-center gap-8 py-10 sm:py-14 md:grid-cols-[minmax(0,1fr)_auto] lg:py-16">
        <div className="min-w-0">
          {crumbs && <Breadcrumbs crumbs={crumbs} className="mb-6" />}
          {eyebrow && <p className="eyebrow mb-4 text-ink/70">{eyebrow}</p>}
          <h1 className="display-lg max-w-[22ch]">{title}</h1>
          {intro && <div className="lead-sm mt-5 max-w-[56ch] text-ink/75">{intro}</div>}
          {children && <div className="mt-8">{children}</div>}
        </div>
        {art && <div className="hidden h-44 w-44 shrink-0 md:block lg:h-52 lg:w-52">{art}</div>}
      </div>
    </section>
  );
}
