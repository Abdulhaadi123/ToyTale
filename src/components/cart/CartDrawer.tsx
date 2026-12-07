"use client";

import { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { Gift, X } from "lucide-react";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useSettings } from "@/components/backend/CatalogProvider";
import { bankTransferEnabled } from "@/data/settings";
import { trapFocus } from "@/lib/focus";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { formatPKR } from "@/lib/format";
import { sortProducts } from "@/lib/commerce/filters";
import { useCartPricing, useLiveCatalog } from "@/lib/commerce/live";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useCartStore } from "@/store/useCartStore";
import type { ProductSummary } from "@/data/catalog";
import { PriceBlock } from "@/components/product/PriceBlock";
import { ProductThumb } from "@/components/product/ProductThumb";
import { TLink } from "@/components/shell/Transition";
import { AddButton } from "./AddButton";
import { CartLineRow, CouponForm, FreeShippingBar, TotalsList } from "./CartParts";
import { ChestIcon } from "./ChestIcon";

function SuggestionRow({ product, onNavigate }: { product: ProductSummary; onNavigate: () => void }) {
  const mediaRef = useRef<HTMLDivElement>(null);
  return (
    <li className="flex items-center gap-4 rounded-[1.4rem] bg-bone p-3 shadow-paper">
      <div ref={mediaRef} className="w-16 shrink-0 overflow-hidden rounded-2xl">
        <ProductThumb product={product} sizes="64px" />
      </div>
      <div className="min-w-0 flex-1">
        <TLink href={`/product/${product.slug}`} onClick={onNavigate} className="block truncate font-display text-[0.95rem] font-bold leading-tight hover:underline">
          {product.name}
        </TLink>
        <PriceBlock product={product} size="sm" className="mt-1" />
      </div>
      <AddButton product={product} from={() => mediaRef.current} className="shrink-0" variant={product.variants ? "pill" : "round"} label="Options" />
    </li>
  );
}

/** The cart, as a drawer from the right (a sheet on phones). */
export function CartDrawer() {
  const open = useCartStore((s) => s.drawerOpen);
  const setOpen = useCartStore((s) => s.setDrawerOpen);
  const giftWrap = useCartStore((s) => s.giftWrap);
  const setGiftWrap = useCartStore((s) => s.setGiftWrap);
  const giftNote = useCartStore((s) => s.giftNote);
  const setGiftNote = useCartStore((s) => s.setGiftNote);
  const totals = useCartPricing();
  const settings = useSettings();
  const live = useBackendLive();
  const catalog = useLiveCatalog();
  const sheet = useMediaQuery("(max-width: 639px)");
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dragControls = useDragControls();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    lockScroll();
    const t = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 80);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Tab" && panelRef.current) trapFocus(e, panelRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      unlockScroll();
      opener?.focus?.({ preventScroll: true });
    };
  }, [open, setOpen]);

  const { lines, itemCount } = totals;
  const suggestions = useMemo(() => {
    const inCart = new Set(lines.map((l) => l.product.id));
    return sortProducts(catalog, "popular")
      .filter((p) => !inCart.has(p.id) && p.stock > 0)
      .slice(0, lines.length ? 2 : 3);
  }, [lines, catalog]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="drawer"
          className="fixed inset-0 z-[80] flex items-end justify-end bg-ink-deep/60 backdrop-blur-[3px] sm:items-stretch"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={close}
        >
          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            initial={sheet ? { y: "100%" } : { x: "104%" }}
            animate={sheet ? { y: 0 } : { x: 0 }}
            exit={sheet ? { y: "100%" } : { x: "104%" }}
            transition={{ type: "spring", damping: 34, stiffness: 320 }}
            drag={sheet ? "y" : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) close();
            }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-[2rem] bg-paper shadow-[0_-30px_60px_-30px_rgba(17,26,48,0.5)] sm:m-3 sm:max-h-none sm:max-w-[29rem] sm:rounded-[2rem] sm:shadow-[-30px_0_60px_-30px_rgba(17,26,48,0.5)]"
          >
            <div className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-3 sm:hidden" onPointerDown={(e) => dragControls.start(e)} aria-hidden="true">
              <span className="h-1.5 w-12 rounded-full bg-ink/20" />
            </div>

            <div className="flex shrink-0 items-center justify-between gap-4 px-6 pb-5 pt-3 sm:pt-6">
              <div className="flex min-w-0 items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-mustard">
                  <ChestIcon className="h-9 w-10" open={itemCount > 0} />
                </span>
                <div className="min-w-0">
                  <h2 id="cart-title" className="font-display text-[1.45rem] font-extrabold leading-none">
                    Your cart
                  </h2>
                  <p className="mt-2 text-sm text-ink-soft">{itemCount === 0 ? "Nothing in here yet" : `${itemCount} ${itemCount === 1 ? "item" : "items"}`}</p>
                </div>
              </div>
              <button ref={closeRef} type="button" onClick={close} aria-label="Close cart" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-bone transition-transform hover:rotate-90">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-ink/10 px-6 py-7">
              {lines.length === 0 ? (
                <div className="flex flex-col items-center text-center">
                  <div className="grid h-28 w-28 place-items-center rounded-full bg-mustard/30">
                    <ChestIcon open className="h-20 w-[5.5rem]" />
                  </div>
                  <h3 className="display-md mt-6">Your cart is empty.</h3>
                  <p className="mt-3 max-w-[18rem] leading-relaxed text-ink-soft">Drag a toy onto the chest, or press the plus button on any product. Or start with one of these favourites.</p>
                  <ul className="mt-8 w-full space-y-3 text-left">
                    {suggestions.map((p) => (
                      <SuggestionRow key={p.id} product={p} onNavigate={close} />
                    ))}
                  </ul>
                  <TLink href="/shop" onClick={close} className="mt-8 rounded-full bg-ink px-7 py-3.5 font-display font-bold text-bone transition-transform hover:scale-105">
                    Shop all toys
                  </TLink>
                </div>
              ) : (
                <div className="space-y-7">
                  <FreeShippingBar remaining={totals.freeShippingRemaining} />

                  <ul className="space-y-4">
                    <AnimatePresence initial={false}>
                      {lines.map((line) => (
                        <motion.li
                          key={line.key}
                          layout
                          initial={{ opacity: 0, y: 12, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, x: 40, scale: 0.95 }}
                          transition={{ type: "spring", stiffness: 340, damping: 30 }}
                        >
                          <CartLineRow line={line} onNavigate={close} size="sm" />
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>

                  <CouponForm totals={totals} />

                  <div className="rounded-[1.5rem] bg-bone p-5 shadow-paper">
                    <label className="flex cursor-pointer items-center justify-between gap-4">
                      <span className="flex items-center gap-3 font-display font-bold">
                        <Gift className="h-5 w-5 text-clay" />
                        Add a gift note
                      </span>
                      <input type="checkbox" checked={giftWrap} onChange={(e) => setGiftWrap(e.target.checked)} className="peer sr-only" />
                      <span
                        aria-hidden="true"
                        className="relative h-7 w-12 shrink-0 rounded-full bg-ink/15 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-bone after:shadow after:transition-transform peer-checked:bg-clay peer-checked:after:translate-x-5 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-clay"
                      />
                    </label>
                    {giftWrap && (
                      <div className="mt-4">
                        <label htmlFor="gift-note" className="sr-only">
                          Gift note
                        </label>
                        <textarea
                          id="gift-note"
                          value={giftNote}
                          onChange={(e) => setGiftNote(e.target.value)}
                          rows={3}
                          maxLength={160}
                          placeholder="A first line for their story…"
                          className="w-full resize-none rounded-2xl bg-paper px-4 py-3 text-sm outline-none ring-1 ring-ink/12 focus:ring-2 focus:ring-clay"
                        />
                        <p className="mt-1.5 text-right text-xs text-ink-soft">{giftNote.length}/160</p>
                      </div>
                    )}
                  </div>

                  {suggestions.length > 0 && (
                    <div>
                      <p className="eyebrow text-ink-soft">You may also like</p>
                      <ul className="mt-4 space-y-3">
                        {suggestions.map((p) => (
                          <SuggestionRow key={p.id} product={p} onNavigate={close} />
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {lines.length > 0 && (
              <div className="shrink-0 border-t border-ink/10 bg-bone px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5">
                <TotalsList totals={totals} />
                <div className="mt-5 grid gap-3">
                  <TLink
                    href="/checkout"
                    onClick={close}
                    className="grid h-14 w-full place-items-center rounded-full bg-clay font-display text-base font-bold text-bone shadow-[0_6px_0_0_var(--color-clay-deep)] transition-all hover:translate-y-[3px] hover:shadow-[0_3px_0_0_var(--color-clay-deep)] active:translate-y-[6px] active:shadow-none"
                  >
                    Checkout · {formatPKR(totals.total)}
                  </TLink>
                  <TLink href="/cart" onClick={close} className="grid h-12 w-full place-items-center rounded-full font-display text-sm font-bold ring-2 ring-ink/15 transition-colors hover:bg-ink hover:text-bone hover:ring-ink">
                    View full cart
                  </TLink>
                </div>
                <p className="mt-4 text-center text-xs leading-relaxed text-ink-soft">
                  {bankTransferEnabled(settings, live) ? "Pay by cash on delivery or bank transfer." : "Pay by cash on delivery."} Delivery across Pakistan{settings.freeShippingThreshold ? `, free over ${formatPKR(settings.freeShippingThreshold)}` : ""}.
                </p>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
