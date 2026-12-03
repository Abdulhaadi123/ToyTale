import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/** A quiet disclosure row built on <details>: works without JavaScript, animates where supported. */
export function Accordion({
  title,
  children,
  defaultOpen = false,
  className,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <details className={cn("acc border-b border-ink/12", className)} open={defaultOpen}>
      <summary className="flex cursor-pointer items-center justify-between gap-6 rounded-lg py-6 font-display text-[1.1rem] font-bold">
        {title}
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink/8">
          <ChevronDown aria-hidden="true" className="acc-chevron h-[1.15rem] w-[1.15rem]" />
        </span>
      </summary>
      <div className="pb-8 pr-12 text-[1rem] leading-[1.75] text-ink/80">{children}</div>
    </details>
  );
}
