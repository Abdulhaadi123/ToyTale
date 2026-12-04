import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Cloud } from "@/components/home/HeroScenery";
import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";
import { SectionEdge } from "@/components/ui/SectionEdge";

/**
 * The heading at the top of listing and info pages: breadcrumbs, title, intro, optional art. It wears a little of
 * the storybook (a sun, two drifting clouds, a paper-cut scalloped seam into the page) and rises in with plain CSS,
 * so it costs no JavaScript and works on every route. It slides up under the floating header (the page's top spacer is
 * cancelled out), so the colour runs right to the top of the screen.
 */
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
  const color = tint ?? "var(--color-paper-deep)";
  return (
    <section
      className={cn("relative isolate -mt-[calc(var(--safe-top)-0.25rem)] pt-[calc(var(--safe-top)-0.25rem)]", className)}
      style={{ backgroundColor: color }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <span className="absolute -right-28 -top-32 h-[28rem] w-[28rem] rounded-full bg-bone/30" />
        <span className="absolute -right-10 -top-14 h-[17rem] w-[17rem] rounded-full bg-bone/40" />
        <Cloud className="absolute left-[52%] top-7 hidden h-12 w-auto opacity-70 md:block" style={{ animation: "bob 11s ease-in-out infinite" }} />
        <Cloud className="absolute bottom-6 left-[8%] hidden h-9 w-auto opacity-55 lg:block" style={{ animation: "bob 9s ease-in-out infinite 1.5s" }} />
      </div>
      <div className="page-container grid items-center gap-8 py-10 sm:py-14 md:grid-cols-[minmax(0,1fr)_auto] lg:py-16">
        <div className="min-w-0">
          {crumbs && <Breadcrumbs crumbs={crumbs} className="mb-6" />}
          {eyebrow && (
            <p className="eyebrow rise mb-4 text-ink/70" style={{ ["--d" as string]: "0.05s" }}>
              {eyebrow}
            </p>
          )}
          <h1 className="display-lg rise max-w-[22ch]" style={{ ["--d" as string]: "0.12s" }}>
            {title}
          </h1>
          {intro && (
            <div className="lead-sm rise mt-5 max-w-[56ch] text-ink/75" style={{ ["--d" as string]: "0.24s" }}>
              {intro}
            </div>
          )}
          {children && (
            <div className="rise mt-8" style={{ ["--d" as string]: "0.36s" }}>
              {children}
            </div>
          )}
        </div>
        {art && (
          <div className="rise hidden h-44 w-44 shrink-0 md:block lg:h-52 lg:w-52" style={{ ["--d" as string]: "0.3s" }}>
            <div className="h-full w-full -rotate-3 transition-transform duration-700 ease-out-expo hover:rotate-0">{art}</div>
          </div>
        )}
      </div>
      <SectionEdge position="bottom" color={color} />
    </section>
  );
}
