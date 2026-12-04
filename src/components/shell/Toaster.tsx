"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useUIStore } from "@/store/useUIStore";
import { TLink } from "./Transition";

/** Short messages at the bottom-left: "Saved to wishlist", "Sold out"… */
export function Toaster() {
  const toasts = useUIStore((s) => s.toasts);
  const dismiss = useUIStore((s) => s.dismissToast);
  const pathname = usePathname();

  useEffect(() => {
    useUIStore.setState({ toasts: [] });
  }, [pathname]);

  return (
    <div className="pointer-events-none fixed bottom-4 left-4 z-[125] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 sm:bottom-6 sm:left-6" aria-live="polite" role="status">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className={cn(
              "pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-bone shadow-lift",
              t.tone === "error" ? "bg-clay-deep" : "bg-ink"
            )}
          >
            {t.tone === "error" ? <TriangleAlert className="h-5 w-5 shrink-0" /> : t.tone === "info" ? <Info className="h-5 w-5 shrink-0 text-sky" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-sage" />}
            <span className="min-w-0 flex-1">{t.message}</span>
            {t.action && (
              <TLink href={t.action.href} onClick={() => dismiss(t.id)} className="shrink-0 rounded-full bg-bone/15 px-3 py-1.5 font-display text-xs font-bold hover:bg-bone hover:text-ink">
                {t.action.label}
              </TLink>
            )}
            <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="grid h-7 w-7 shrink-0 place-items-center rounded-full hover:bg-bone/15">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
