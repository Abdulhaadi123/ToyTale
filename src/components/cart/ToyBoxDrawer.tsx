"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { CheckCircle2, Gift, Minus, Plus, Trash2, X } from "lucide-react";
import { TOY_CATALOG, type ToyProduct } from "@/data/toys";
import { BUNDLE_THRESHOLD } from "@/lib/box";
import { formatAmount, formatToyPrice } from "@/lib/currency";
import { trapFocus } from "@/lib/focus";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { playSuccess } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useBoxSummary, useCurrency, useToyBoxStore } from "@/store/useToyBoxStore";
import { ProductMedia } from "@/components/product/ProductMedia";
import { TLink } from "@/components/shell/Transition";
import { AddButton } from "./AddButton";
import { ChestIcon } from "./ChestIcon";

/** A small "add this too" row, used for the empty box and for completing a set. */
function SuggestionRow({ toy, onNavigate }: { toy: ToyProduct; onNavigate: () => void }) {
  const currency = useCurrency();
  const mediaRef = useRef<HTMLDivElement>(null);
  return (
    <li className="flex items-center gap-4 rounded-[1.4rem] bg-bone p-3 shadow-paper">
      <div ref={mediaRef} className="w-16 shrink-0">
        <ProductMedia toy={toy} sizes="64px" className="rounded-2xl" shapeScale={0.9} />
      </div>
      <div className="min-w-0 flex-1">
        <TLink
          href={`/toys/${toy.slug}`}
          onClick={onNavigate}
          className="block truncate font-display text-[0.95rem] font-bold leading-tight hover:underline"
        >
          {toy.name}
        </TLink>
        <p className="mt-1 text-sm text-ink-soft">{formatToyPrice(toy, currency)}</p>
      </div>
      <AddButton toy={toy} from={() => mediaRef.current} className="shrink-0" />
    </li>
  );
}

export function ToyBoxDrawer() {
  const open = useToyBoxStore((s) => s.drawerOpen);
  const setOpen = useToyBoxStore((s) => s.setDrawerOpen);
  const changeQuantity = useToyBoxStore((s) => s.changeQuantity);
  const removeFromBox = useToyBoxStore((s) => s.removeFromBox);
  const clearBox = useToyBoxStore((s) => s.clearBox);
  const giftWrap = useToyBoxStore((s) => s.giftWrap);
  const setGiftWrap = useToyBoxStore((s) => s.setGiftWrap);
  const giftNote = useToyBoxStore((s) => s.giftNote);
  const setGiftNote = useToyBoxStore((s) => s.setGiftNote);
  const toggleCurrency = useToyBoxStore((s) => s.toggleCurrency);
  const soundEnabled = useToyBoxStore((s) => s.soundEnabled);
  const summary = useBoxSummary();
  const currency = useCurrency();
  const sheet = useMediaQuery("(max-width: 639px)");
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dragControls = useDragControls();
  const [reserved, setReserved] = useState(false);

  const close = () => {
    setOpen(false);
    setReserved(false);
  };

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    lockScroll();
    const t = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 80);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setReserved(false);
      }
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

  const reserve = () => {
    playSuccess(soundEnabled);
    confetti({
      particleCount: 90,
      spread: 90,
      origin: { x: sheet ? 0.5 : 0.85, y: 0.6 },
      colors: ["#c8553d", "#e3a53b", "#8aab94", "#5a8cb3", "#f1c1b0"],
      disableForReducedMotion: true,
      zIndex: 130,
    });
    setReserved(true);
  };

  const { lines, count } = summary;
  const progress = Math.min(count, BUNDLE_THRESHOLD);
  const suggestions = useMemo(() => {
    const inBox = new Set(lines.map((l) => l.toy.id));
    return TOY_CATALOG.filter((t) => !inBox.has(t.id)).slice(0, lines.length ? 2 : 3);
  }, [lines]);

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
            aria-labelledby="toybox-title"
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
            {/* grab handle (mobile): drag down to close */}
            <div
              className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-3 sm:hidden"
              onPointerDown={(e) => dragControls.start(e)}
              aria-hidden="true"
            >
              <span className="h-1.5 w-12 rounded-full bg-ink/20" />
            </div>

            <div className="flex shrink-0 items-center justify-between gap-4 px-6 pb-5 pt-3 sm:pt-6">
              <div className="flex min-w-0 items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-mustard">
                  <ChestIcon className="h-9 w-10" open={count > 0} />
                </span>
                <div className="min-w-0">
                  <h2 id="toybox-title" className="font-display text-[1.45rem] font-extrabold leading-none">
                    Your Toy Box
                  </h2>
                  <p className="mt-2 text-sm text-ink-soft">
                    {count === 0 ? "Nothing packed yet" : `${count} ${count === 1 ? "toy" : "toys"} packed`}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={toggleCurrency}
                  aria-label={`Prices in ${currency}. Switch currency`}
                  className="flex h-10 items-center rounded-full bg-ink/8 p-1 font-display text-[0.7rem] font-bold tracking-wider"
                >
                  {(["PKR", "USD"] as const).map((c) => (
                    <span
                      key={c}
                      className={cn(
                        "grid h-8 w-10 place-items-center rounded-full transition-colors duration-300",
                        currency === c ? "bg-ink text-bone" : "text-ink/60"
                      )}
                    >
                      {c}
                    </span>
                  ))}
                </button>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={close}
                  aria-label="Close Toy Box"
                  className="grid h-10 w-10 place-items-center rounded-full bg-ink text-bone transition-transform hover:rotate-90"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-ink/10 px-6 py-7"
            >
              {reserved ? (
                <div className="flex min-h-full flex-col items-center justify-center py-8 text-center">
                  <CheckCircle2 className="h-16 w-16 text-sage-deep" />
                  <h3 className="display-md mt-6">Your box is packed.</h3>
                  <ul className="mt-6 flex flex-wrap justify-center gap-3" aria-label="What is in the box">
                    {lines.map(({ toy }) => (
                      <li key={toy.id} className="w-14">
                        <ProductMedia toy={toy} sizes="56px" className="rounded-2xl" shapeScale={0.9} />
                      </li>
                    ))}
                  </ul>
                  <p className="mt-6 max-w-[22rem] leading-relaxed text-ink-soft">
                    This is a demo reservation. Nothing was charged and nothing was sent, because checkout
                    isn&rsquo;t live yet. When it is, this is where it begins.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      clearBox();
                      setReserved(false);
                      setOpen(false);
                    }}
                    className="mt-8 rounded-full bg-clay px-7 py-3.5 font-display font-bold text-bone shadow-[0_5px_0_0_var(--color-clay-deep)] transition-transform hover:translate-y-0.5"
                  >
                    Start a new box
                  </button>
                </div>
              ) : lines.length === 0 ? (
                <div className="flex flex-col items-center text-center">
                  <div className="grid h-28 w-28 place-items-center rounded-full bg-mustard/30">
                    <ChestIcon open className="h-20 w-[5.5rem]" />
                  </div>
                  <h3 className="display-md mt-6">Nothing in here yet.</h3>
                  <p className="mt-3 max-w-[18rem] leading-relaxed text-ink-soft">
                    Drag a toy onto the chest, or press the plus button on any toy. Or start with one of these.
                  </p>
                  <ul className="mt-8 w-full space-y-3 text-left">
                    {suggestions.map((t) => (
                      <SuggestionRow key={t.id} toy={t} onNavigate={close} />
                    ))}
                  </ul>
                  <TLink
                    href="/toys"
                    onClick={close}
                    className="mt-8 rounded-full bg-ink px-7 py-3.5 font-display font-bold text-bone transition-transform hover:scale-105"
                  >
                    Browse the shelf
                  </TLink>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* pack-3 saving */}
                  <div className="rounded-[1.6rem] bg-sage/35 p-5">
                    <div className="flex items-center justify-between gap-4 font-display text-[0.95rem] font-bold">
                      <span>
                        {summary.toysToDiscount === 0
                          ? "Pack saving unlocked"
                          : `Add ${summary.toysToDiscount} more, save 10%`}
                      </span>
                      <span className="text-sage-deep">
                        {summary.toysToDiscount === 0 ? "10% off" : `${progress}/${BUNDLE_THRESHOLD}`}
                      </span>
                    </div>
                    <div className="mt-3 flex gap-1.5">
                      {Array.from({ length: BUNDLE_THRESHOLD }).map((_, i) => (
                        <span
                          key={i}
                          className={cn(
                            "h-2 flex-1 rounded-full transition-colors duration-500",
                            i < progress ? "bg-sage-deep" : "bg-ink/12"
                          )}
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-ink-soft">Demo pricing carried over from the prototype.</p>
                  </div>

                  <ul className="space-y-4">
                    <AnimatePresence initial={false}>
                      {lines.map(({ toy, quantity }) => (
                        <motion.li
                          key={toy.id}
                          layout
                          initial={{ opacity: 0, y: 12, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, x: 40, scale: 0.95 }}
                          transition={{ type: "spring", stiffness: 340, damping: 30 }}
                          className="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-4 rounded-[1.6rem] bg-bone p-4 shadow-paper"
                        >
                          <ProductMedia toy={toy} sizes="84px" className="rounded-[1.1rem]" shapeScale={0.9} />
                          <div className="flex min-w-0 flex-col">
                            <div className="flex items-start justify-between gap-2">
                              <TLink
                                href={`/toys/${toy.slug}`}
                                onClick={close}
                                className="font-display text-[0.98rem] font-bold leading-snug hover:underline"
                              >
                                {toy.name}
                              </TLink>
                              <button
                                type="button"
                                onClick={() => removeFromBox(toy.id)}
                                aria-label={`Remove ${toy.name}`}
                                className="-mr-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink/40 transition-colors hover:bg-clay/15 hover:text-clay-deep"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            <p className="story-voice mt-0.5 text-[1.02rem] leading-snug text-ink-soft">
                              {toy.character.name} · {toy.ageLabel}
                            </p>
                            <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                              <div className="flex items-center rounded-full bg-ink/8 p-1">
                                <button
                                  type="button"
                                  onClick={() => changeQuantity(toy.id, -1)}
                                  aria-label={`One fewer ${toy.name}`}
                                  className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-ink hover:text-bone"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-7 text-center font-display text-sm font-bold" aria-live="polite">
                                  {quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => changeQuantity(toy.id, 1)}
                                  aria-label={`One more ${toy.name}`}
                                  className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-ink hover:text-bone"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <span className="font-display font-extrabold">
                                {formatAmount(toy.priceUSD * quantity, toy.pricePKR * quantity, currency)}
                              </span>
                            </div>
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>

                  {suggestions.length > 0 && (
                    <div>
                      <p className="eyebrow text-ink-soft">Complete the set</p>
                      <ul className="mt-4 space-y-3">
                        {suggestions.map((t) => (
                          <SuggestionRow key={t.id} toy={t} onNavigate={close} />
                        ))}
                      </ul>
                    </div>
                  )}

                  {summary.skills.length > 0 && (
                    <div>
                      <p className="eyebrow text-ink-soft">What this box invites</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {summary.skills.map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-bone px-3.5 py-1.5 text-xs font-semibold shadow-paper"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="rounded-[1.6rem] bg-bone p-5 shadow-paper">
                    <label className="flex cursor-pointer items-center justify-between gap-4">
                      <span className="flex items-center gap-3 font-display font-bold">
                        <Gift className="h-5 w-5 text-clay" />
                        Wrap it as a gift
                      </span>
                      <input
                        type="checkbox"
                        checked={giftWrap}
                        onChange={(e) => setGiftWrap(e.target.checked)}
                        className="peer sr-only"
                      />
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
                </div>
              )}
            </div>

            {!reserved && lines.length > 0 && (
              <div className="shrink-0 border-t border-ink/10 bg-bone px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5">
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between text-ink-soft">
                    <dt>Subtotal</dt>
                    <dd>{formatAmount(summary.subtotalUSD, summary.subtotalPKR, currency)}</dd>
                  </div>
                  {summary.discountUSD > 0 && (
                    <div className="flex justify-between font-semibold text-sage-deep">
                      <dt>Pack saving (10%)</dt>
                      <dd>−{formatAmount(summary.discountUSD, summary.discountPKR, currency)}</dd>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between pt-2 font-display text-[1.4rem] font-extrabold">
                    <dt>Total</dt>
                    <dd>{formatAmount(summary.totalUSD, summary.totalPKR, currency)}</dd>
                  </div>
                </dl>
                <button
                  type="button"
                  onClick={reserve}
                  className="mt-5 h-14 w-full rounded-full bg-clay font-display text-base font-bold text-bone shadow-[0_6px_0_0_var(--color-clay-deep)] transition-all hover:translate-y-[3px] hover:shadow-[0_3px_0_0_var(--color-clay-deep)] active:translate-y-[6px] active:shadow-none"
                >
                  Reserve my Toy Box
                </button>
                <p className="mt-4 text-center text-xs leading-relaxed text-ink-soft">
                  Demo only: checkout and delivery aren&rsquo;t live yet, so nothing is charged.
                </p>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
