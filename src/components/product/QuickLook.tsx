"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { chapterById, toyById, TOY_CATALOG } from "@/data/toys";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { trapFocus } from "@/lib/focus";
import { TLink } from "@/components/shell/Transition";
import { PriceAndAdd } from "./PriceAndAdd";
import { ProductGallery } from "./ProductGallery";

interface QuickLookApi {
  open: (toyId: string, list?: string[]) => void;
  close: () => void;
}

const QuickLookContext = createContext<QuickLookApi | null>(null);

export function useQuickLook(): QuickLookApi {
  const ctx = useContext(QuickLookContext);
  if (!ctx) throw new Error("useQuickLook must be used inside QuickLookProvider");
  return ctx;
}

/**
 * Quick Look: a roomy product preview that opens in place, so people can compare
 * toys and add one to the box without losing their spot on the page.
 */
export function QuickLookProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ id: string; list: string[] } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const open = useCallback((toyId: string, list?: string[]) => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    setState({ id: toyId, list: list && list.length ? list : TOY_CATALOG.map((t) => t.id) });
  }, []);
  const close = useCallback(() => setState(null), []);
  const api = useMemo(() => ({ open, close }), [open, close]);

  const step = useCallback((d: number) => {
    setState((s) => {
      if (!s) return s;
      const i = s.list.indexOf(s.id);
      return { ...s, id: s.list[(i + d + s.list.length) % s.list.length] };
    });
  }, []);

  const isOpen = state !== null;
  useEffect(() => {
    if (!isOpen) return;
    lockScroll();
    const t = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Tab" && panelRef.current) trapFocus(e, panelRef.current);
    };
    window.addEventListener("keydown", onKey);
    const returnTo = returnFocus.current;
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      unlockScroll();
      returnTo?.focus?.({ preventScroll: true });
    };
  }, [isOpen, close, step]);

  const toy = state ? toyById(state.id) : null;
  const position = state ? state.list.indexOf(state.id) + 1 : 0;

  return (
    <QuickLookContext.Provider value={api}>
      {children}
      <AnimatePresence>
        {state && toy && (
          <motion.div
            key="quicklook"
            className="fixed inset-0 z-[85] flex items-end justify-center bg-ink-deep/60 p-0 backdrop-blur-[3px] sm:items-center sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={close}
          >
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="quicklook-title"
              initial={{ opacity: 0, y: 40, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[94svh] w-full max-w-[72rem] flex-col overflow-hidden rounded-t-[2rem] bg-paper shadow-[0_50px_100px_-30px_rgba(17,26,48,0.6)] sm:max-h-[90svh] sm:rounded-[2.4rem]"
            >
              <div className="flex items-center justify-between gap-4 border-b border-ink/10 px-5 py-4 sm:px-8">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous toy"
                    className="grid h-10 w-10 place-items-center rounded-full bg-ink/8 transition-colors hover:bg-ink hover:text-bone"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next toy"
                    className="grid h-10 w-10 place-items-center rounded-full bg-ink/8 transition-colors hover:bg-ink hover:text-bone"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <p className="eyebrow ml-2 tabular-nums text-ink-soft">
                    Quick look · {position} / {state.list.length}
                  </p>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={close}
                  aria-label="Close quick look"
                  className="grid h-10 w-10 place-items-center rounded-full bg-ink text-bone transition-transform hover:rotate-90"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div
                data-lenis-prevent
                className="grid min-h-0 flex-1 gap-8 overflow-y-auto overscroll-contain p-5 sm:p-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14"
              >
                <ProductGallery key={`gallery-${toy.id}`} toy={toy} variant="modal" draggable={false} className="min-w-0" />

                <div key={`info-${toy.id}`} className="fade-up flex min-w-0 flex-col justify-start py-1 lg:pr-2 lg:pt-4">
                  <p className="eyebrow" style={{ color: toy.accentHex }}>
                    No. {toy.no} · {chapterById(toy.ageGroup).collection}
                  </p>
                  <h2 id="quicklook-title" className="display-lg mt-4" style={{ ["--fs" as string]: "clamp(1.9rem, 2.9vw, 2.65rem)" }}>
                    {toy.name}
                  </h2>
                  <p className="lead-sm mt-3 text-ink-soft">
                    {toy.character.name}, {toy.character.role.toLowerCase()}. {toy.tagline}
                  </p>
                  <p className="body mt-6 max-w-[46ch] text-ink/80">{toy.storyLine}</p>

                  <dl className="mt-8 grid grid-cols-3 gap-6 border-y border-ink/10 py-6 text-sm">
                    <div>
                      <dt className="eyebrow text-ink-soft">Ages</dt>
                      <dd className="mt-2 font-display font-bold leading-snug">{toy.ageLabel}</dd>
                    </div>
                    <div>
                      <dt className="eyebrow text-ink-soft">Made of</dt>
                      <dd className="mt-2 font-display font-bold leading-snug">{toy.material}</dd>
                    </div>
                    <div>
                      <dt className="eyebrow text-ink-soft">In the box</dt>
                      <dd className="mt-2 font-display font-bold leading-snug">{toy.piecesLabel}</dd>
                    </div>
                  </dl>

                  <div className="mt-8">
                    <PriceAndAdd toy={toy} />
                  </div>

                  <TLink
                    href={`/toys/${toy.slug}`}
                    onClick={close}
                    className="group mt-8 inline-flex items-center gap-2 self-start font-display font-bold underline-offset-4 hover:underline"
                  >
                    See the full page
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </TLink>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </QuickLookContext.Provider>
  );
}
