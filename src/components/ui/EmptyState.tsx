import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A friendly "nothing here yet" block with a way forward. The title is a second-level heading, because most pages have their own
 * title above it; when this block is the whole page, pass `headingAs="h1"` so the page still has a top-level heading.
 */
export function EmptyState({ icon, title, text, children, className, headingAs: Heading = "h2" }: { icon: ReactNode; title: string; text?: ReactNode; children?: ReactNode; className?: string; headingAs?: "h1" | "h2" }) {
  return (
    <div className={cn("mx-auto flex max-w-xl flex-col items-center rounded-[2rem] bg-bone px-6 py-14 text-center shadow-paper sm:px-12", className)}>
      <span className="grid h-20 w-20 place-items-center rounded-full bg-mustard/30 text-ink [&_svg]:h-9 [&_svg]:w-9">{icon}</span>
      <Heading className="display-md mt-7">{title}</Heading>
      {text && <p className="mt-4 max-w-[40ch] leading-relaxed text-ink-soft">{text}</p>}
      {children && <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{children}</div>}
    </div>
  );
}

export const linkButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-7 font-display font-bold text-bone transition-transform duration-300 ease-spring hover:scale-105 active:scale-95";
export const ghostButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 font-display font-bold ring-2 ring-ink/20 transition-colors hover:bg-ink hover:text-bone hover:ring-ink";
