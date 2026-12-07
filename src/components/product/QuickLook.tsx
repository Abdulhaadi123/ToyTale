"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { brandName, CATEGORY_BY_ID, SKILLS, getProduct, type ProductSummary } from "@/data/catalog";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { trapFocus } from "@/lib/focus";
import { useLiveCatalog } from "@/lib/commerce/live";
import { TLink } from "@/components/shell/Transition";
import { RatingStars } from "@/components/ui/RatingStars";
import { toyById } from "@/data/toys";
import { BuyBox } from "./BuyBox";
import { ProductGallery } from "./ProductGallery";

interface QuickLookApi {
  open: (productId: string, list?: string[]) => void;
  close: () => void;
}

const QuickLookContext = createContext<QuickLookApi | null>(null);

export function useQuickLook(): QuickLookApi {
  const ctx = useContext(QuickLookContext);
  if (!ctx) throw new Error("useQuickLook must be used inside QuickLookProvider");
  return ctx;
}

function QuickLookBody({ product, onClose }: { product: ProductSummary; onClose: () => void }) {
  const [variantId, setVariantId] = useState<string | undefined>(product.variants?.options[0]?.id);
  const story = product.hasStory ? toyById(product.id) : undefined;
  const category = CATEGORY_BY_ID[product.categories[0]];
  return (
    <div data-lenis-prevent className="grid min-h-0 flex-1 gap-8 overflow-y-auto overscroll-contain p-5 sm:p-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
      <ProductGallery key={`gallery-${product.id}`} product={product} story={story} variantId={variantId} variant="modal" draggable={false} className="min-w-0" />

      <div key={`info-${product.id}`} className="fade-up flex min-w-0 flex-col justify-start gap-6 py-1 lg:pr-2 lg:pt-2">
        <div>
          <p className="eyebrow" style={{ color: product.accent }}>
            {brandName(product.brand)} · {category.name}
          </p>
          <h2 id="quicklook-title" className="display-lg mt-3" style={{ ["--fs" as string]: "clamp(1.7rem, 2.6vw, 2.4rem)" }}>
            {product.name}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <RatingStars value={product.rating} count={product.reviewCount} />
            <span className="text-sm text-ink-soft">Ages {product.ageLabel}</span>
          </div>
          <p className="lead-sm mt-4 text-ink-soft">{product.tagline}</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Skills it supports">
            {product.skills.slice(0, 3).map((id) => (
              <li key={id} className="rounded-full bg-ink/7 px-3 py-1.5 text-xs font-bold">
                {SKILLS.find((s) => s.id === id)?.label}
              </li>
            ))}
          </ul>
        </div>

        <BuyBox product={product} variantId={variantId} onVariantChange={setVariantId} compact />

        <TLink href={`/product/${product.slug}`} onClick={onClose} className="group inline-flex items-center gap-2 self-start font-display font-bold underline-offset-4 hover:underline">
          See the full product page
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </TLink>
      </div>
    </div>
  );
}

/**
 * Quick Look: a roomy product preview that opens in place, so people can compare
 * toys and add one to the cart without losing their spot on the page.
 */
export function QuickLookProvider({ children }: { children: ReactNode }) {
  const catalog = useLiveCatalog();
  const [state, setState] = useState<{ id: string; list: string[] } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const open = useCallback((productId: string, list?: string[]) => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    setState({ id: productId, list: list && list.length ? list : [productId] });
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

  const product = state ? (catalog.find((p) => p.id === state.id) ?? getProduct(state.id)) : undefined;
  const position = state ? state.list.indexOf(state.id) + 1 : 0;
  const many = (state?.list.length ?? 0) > 1;

  return (
    <QuickLookContext.Provider value={api}>
      {children}
      <AnimatePresence>
        {state && product && (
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
                  {many && (
                    <>
                      <button type="button" onClick={() => step(-1)} aria-label="Previous product" className="grid h-10 w-10 place-items-center rounded-full bg-ink/8 transition-colors hover:bg-ink hover:text-bone">
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button type="button" onClick={() => step(1)} aria-label="Next product" className="grid h-10 w-10 place-items-center rounded-full bg-ink/8 transition-colors hover:bg-ink hover:text-bone">
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                  <p className="eyebrow ml-2 tabular-nums text-ink-soft">
                    Quick look{many ? ` · ${position} / ${state.list.length}` : ""}
                  </p>
                </div>
                <button ref={closeRef} type="button" onClick={close} aria-label="Close quick look" className="grid h-10 w-10 place-items-center rounded-full bg-ink text-bone transition-transform hover:rotate-90">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <QuickLookBody key={product.id} product={product} onClose={close} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </QuickLookContext.Provider>
  );
}
