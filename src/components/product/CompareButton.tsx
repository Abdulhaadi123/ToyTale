"use client";

import { Scale } from "lucide-react";
import { cn } from "@/lib/cn";
import { useHydrated } from "@/hooks/useHydrated";
import { useUIStore } from "@/store/useUIStore";
import { COMPARE_MAX, useCompareStore } from "@/store/useShopperStore";

/** Adds a product to the comparison list (up to four). */
export function CompareButton({
  productId,
  name,
  className,
  withLabel = false,
}: {
  productId: string;
  name: string;
  className?: string;
  withLabel?: boolean;
}) {
  const hydrated = useHydrated();
  const inList = useCompareStore((s) => s.ids.includes(productId));
  const on = hydrated && inList;
  const onClick = () => {
    const res = useCompareStore.getState().toggle(productId);
    const push = useUIStore.getState().pushToast;
    if (res === "full") push(`You can compare up to ${COMPARE_MAX} products. Remove one first.`, { tone: "info", action: { label: "Open compare", href: "/compare" } });
    else if (res === "added") push(`Added ${name} to compare.`, { tone: "info", action: { label: "Compare", href: "/compare" } });
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from compare` : `Compare ${name}`}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-display text-sm font-bold transition-all duration-300",
        withLabel ? "h-11 px-5 ring-2 ring-ink/15 hover:bg-ink hover:text-bone" : "h-10 w-10 bg-bone/95 text-ink shadow-paper backdrop-blur-sm hover:bg-ink hover:text-bone",
        on && (withLabel ? "bg-ink text-bone ring-ink" : "bg-ink text-bone"),
        className
      )}
    >
      <Scale className="h-[1.1rem] w-[1.1rem]" />
      {withLabel && (on ? "In compare" : "Compare")}
    </button>
  );
}
