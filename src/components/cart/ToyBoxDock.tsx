"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toyById } from "@/data/toys";
import { formatAmount } from "@/lib/currency";
import { cn } from "@/lib/cn";
import { useBoxSummary, useCurrency, useToyBoxStore } from "@/store/useToyBoxStore";
import { useUIStore } from "@/store/useUIStore";
import { useFinePointer } from "@/hooks/useMediaQuery";
import { ChestIcon } from "./ChestIcon";
import { useDragActions, useDragState } from "./ToyBoxProvider";

/**
 * The persistent Toy Box: a small chest tucked into the bottom-right corner so it never
 * sits on top of what you're reading. It says hello once, opens its lid and grows into a
 * big drop target while you carry a toy, and bounces when one lands.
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
  const introDone = useUIStore((s) => s.introDone);
  const fine = useFinePointer();
  const [hint, setHint] = useState(false);

  const over = overZone === "dock";
  const carrying = dragging !== null;
  const lastToy = lastAddedId ? toyById(lastAddedId) : null;
  const { count } = summary;

  // introduce the chest once per visit (mouse and pen only: on touch screens the label would
  // cover content and "drag" needs a press-and-hold), then let it settle into a quiet corner
  useEffect(() => {
    if (!introDone || !fine) return;
    let shown = false;
    try {
      shown = sessionStorage.getItem("tt-dock-hint") === "1";
      sessionStorage.setItem("tt-dock-hint", "1");
    } catch {}
    if (shown) return;
    const on = window.setTimeout(() => setHint(true), 1400);
    const off = window.setTimeout(() => setHint(false), 6600);
    return () => {
      window.clearTimeout(on);
      window.clearTimeout(off);
    };
  }, [introDone, fine]);

  let headline = "Toy Box";
  let sub = "Drag toys in here";
  if (over) {
    headline = "Let go to pack it";
    sub = "Right into the box";
  } else if (carrying) {
    headline = "Drop it in here";
    sub = "The lid is open";
  } else if (count > 0) {
    headline = `${count} ${count === 1 ? "toy" : "toys"} packed`;
    sub =
      summary.toysToDiscount > 0
        ? `Pack ${summary.toysToDiscount} more, save 10%`
        : formatAmount(summary.totalUSD, summary.totalPKR, currency);
  }

  const expanded = carrying || (hint && count === 0);

  return (
    <div
      className={cn(
        "pointer-events-none fixed bottom-4 right-4 z-[55] flex flex-col items-end gap-3 transition-transform duration-700 ease-out-expo sm:bottom-6 sm:right-6",
        hidden && "translate-y-[220%]"
      )}
      aria-hidden={hidden || undefined}
    >
      {pulse > 0 && lastToy && (
        <div
          key={pulse}
          className="toast rounded-full bg-ink px-4 py-2 font-display text-sm font-bold text-bone shadow-lift"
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
        data-expanded={expanded || undefined}
        style={{ transformOrigin: "100% 100%" }}
        animate={{ scale: over ? 1.18 : carrying ? 1.1 : 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 22 }}
        className={cn(
          "group pointer-events-auto relative flex h-16 items-center rounded-full pl-2.5 pr-2.5 shadow-lift ring-1 ring-ink/10 transition-colors duration-300",
          over ? "bg-mustard" : "bg-bone",
          carrying && !over && "outline-2 outline-offset-4 outline-dashed outline-clay"
        )}
      >
        <motion.span
          key={pulse}
          className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-mustard/35"
          animate={pulse > 0 ? { scale: [1, 1.24, 0.94, 1], rotate: [0, -9, 7, 0] } : undefined}
          transition={{ duration: 0.65, ease: "easeOut" }}
        >
          <ChestIcon open={over || carrying} className="h-8 w-9" />
          {count > 0 && (
            <span className="absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-clay px-1.5 font-display text-xs font-extrabold text-bone ring-2 ring-bone">
              {count}
            </span>
          )}
        </motion.span>

        {/* the label grows out of the chest on hover, focus, a first hello, or while carrying */}
        <span
          className={cn(
            "grid overflow-hidden text-left transition-[max-width,opacity,margin] duration-500 ease-out-expo",
            "max-w-0 opacity-0 group-hover:ml-3 group-hover:mr-3 group-hover:max-w-[16rem] group-hover:opacity-100 group-focus-visible:ml-3 group-focus-visible:mr-3 group-focus-visible:max-w-[16rem] group-focus-visible:opacity-100",
            "group-data-[expanded=true]:ml-3 group-data-[expanded=true]:mr-3 group-data-[expanded=true]:max-w-[16rem] group-data-[expanded=true]:opacity-100"
          )}
        >
          <span className="block whitespace-nowrap font-display text-[0.95rem] font-extrabold leading-tight text-ink">
            {headline}
          </span>
          <span className="block whitespace-nowrap text-[0.78rem] font-medium leading-tight text-ink-soft">
            {sub}
          </span>
        </span>
      </motion.button>
    </div>
  );
}
