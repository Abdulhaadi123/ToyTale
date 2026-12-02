"use client";

import { motion } from "framer-motion";
import { ChevronUp } from "lucide-react";
import { toyById } from "@/data/toys";
import { formatAmount } from "@/lib/currency";
import { cn } from "@/lib/cn";
import { useBoxSummary, useCurrency, useToyBoxStore } from "@/store/useToyBoxStore";
import { useUIStore } from "@/store/useUIStore";
import { ChestIcon } from "./ChestIcon";
import { useDragActions, useDragState } from "./ToyBoxProvider";

/**
 * The persistent Toy Box: a chest that sits at the bottom of every page. Its lid
 * opens as you carry a toy toward it, and it bounces when something lands.
 */
export function ToyBoxDock() {
  const { registerDropZone } = useDragActions();
  const { dragging, overZone } = useDragState();
  const summary = useBoxSummary();
  const currency = useCurrency();
  const pulse = useToyBoxStore((s) => s.pulse);
  const lastAddedId = useToyBoxStore((s) => s.lastAddedId);
  const setDrawerOpen = useToyBoxStore((s) => s.setDrawerOpen);
  const hidden = useUIStore((s) => s.dockHidden);

  const over = overZone === "dock";
  const carrying = dragging !== null;
  const lastToy = lastAddedId ? toyById(lastAddedId) : null;
  const { count } = summary;

  let headline = "Your Toy Box is empty";
  let sub = "Drag any toy in here";
  if (over) {
    headline = "Let go to pack it!";
    sub = "Right into the box";
  } else if (carrying) {
    headline = "Drop it in here";
    sub = "The lid is open";
  } else if (count > 0) {
    headline = `${count} ${count === 1 ? "toy" : "toys"} packed`;
    sub =
      summary.toysToDiscount > 0
        ? `Pack ${summary.toysToDiscount} more, save 10%`
        : `${formatAmount(summary.totalUSD, summary.totalPKR, currency)} · 10% pack saving`;
  }

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-3 z-[55] flex flex-col items-center px-3 transition-transform duration-700 ease-out-expo sm:bottom-5",
        hidden && "translate-y-[220%]"
      )}
      aria-hidden={hidden || undefined}
    >
      {pulse > 0 && lastToy && (
        <div
          key={pulse}
          className="toast mb-3 rounded-full bg-ink px-4 py-2 font-display text-sm font-bold text-bone shadow-lift"
          role="presentation"
        >
          <span className="text-mustard">{lastToy.character.name}</span> hopped into the box
        </div>
      )}

      <motion.button
        type="button"
        ref={(el) => {
          registerDropZone("dock", el);
          return () => registerDropZone("dock", null);
        }}
        onClick={() => setDrawerOpen(true)}
        tabIndex={hidden ? -1 : 0}
        aria-label={`Open your Toy Box. ${count} ${count === 1 ? "toy" : "toys"} inside.`}
        data-cursor="Open"
        animate={{ scale: over ? 1.14 : carrying ? 1.06 : 1, y: over ? -10 : 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 22 }}
        className={cn(
          "pointer-events-auto relative flex items-center gap-3 rounded-full py-2 pl-3 pr-3 shadow-lift ring-1 ring-ink/10 transition-colors duration-300 sm:pr-4",
          over ? "bg-mustard" : "bg-bone",
          carrying && !over && "outline-2 outline-offset-4 outline-dashed outline-clay"
        )}
      >
        <motion.span
          key={pulse}
          className="relative block"
          animate={pulse > 0 ? { scale: [1, 1.28, 0.94, 1], rotate: [0, -9, 7, 0] } : undefined}
          transition={{ duration: 0.65, ease: "easeOut" }}
        >
          <ChestIcon open={over || carrying} className="h-11 w-12" />
          {count > 0 && (
            <span className="absolute -right-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-clay px-1.5 font-display text-xs font-extrabold text-bone ring-2 ring-bone">
              {count}
            </span>
          )}
        </motion.span>
        <span className="min-w-0 pr-1 text-left">
          <span className="block font-display text-[0.95rem] font-extrabold leading-tight text-ink">
            {headline}
          </span>
          <span className="block text-[0.75rem] font-medium leading-tight text-ink-soft">
            {sub}
          </span>
        </span>
        <ChevronUp className="hidden h-4 w-4 text-ink/50 sm:block" />
      </motion.button>
    </div>
  );
}
