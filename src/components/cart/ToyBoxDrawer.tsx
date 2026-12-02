"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Gift, Minus, Plus, Trash2, X } from "lucide-react";
import { BUNDLE_THRESHOLD } from "@/lib/box";
import { formatAmount } from "@/lib/currency";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { SHAPE_CLASS } from "@/lib/shapes";
import { playSuccess } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useBoxSummary, useCurrency, useToyBoxStore } from "@/store/useToyBoxStore";
import { TLink } from "@/components/shell/Transition";
import { ChestIcon } from "./ChestIcon";

function trapFocus(e: KeyboardEvent, root: HTMLElement) {
  const focusable = root.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), textarea, input, [tabindex]:not([tabindex="-1"])'
  );
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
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
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [reserved, setReserved] = useState(false);

  const close = () => {
    setOpen(false);
    setReserved(false);
  };

  useEffect(() => {
    if (!open) return;
    lockScroll();
    const t = window.setTimeout(() => closeRef.current?.focus(), 80);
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
    };
  }, [open, setOpen]);

  const reserve = () => {
    playSuccess(soundEnabled);
    confetti({
      particleCount: 90,
      spread: 90,
      origin: { x: 0.85, y: 0.6 },
      colors: ["#c8553d", "#e3a53b", "#8aab94", "#5a8cb3", "#f1c1b0"],
      disableForReducedMotion: true,
      zIndex: 130,
    });
    setReserved(true);
  };

  const { lines, count } = summary;
  const progress = Math.min(count, BUNDLE_THRESHOLD);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="drawer"
          className="fixed inset-0 z-[80] flex justify-end bg-ink-deep/60 backdrop-blur-[3px]"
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
            aria-label="Your Toy Box"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-[28rem] flex-col bg-paper shadow-[-30px_0_60px_-30px_rgba(17,26,48,0.5)]"
          >
            <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mustard">
                  <ChestIcon className="h-8 w-9" open={count > 0} />
                </span>
                <div>
                  <h2 className="font-display text-xl font-extrabold leading-none">
                    Your Toy Box
                  </h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    {count} {count === 1 ? "toy" : "toys"} packed
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleCurrency}
                  className="h-9 rounded-full bg-ink/8 px-3.5 font-display text-xs font-bold tracking-wider transition-colors hover:bg-ink hover:text-bone"
                  aria-label={`Prices in ${currency}. Switch currency`}
                >
                  {currency}
                </button>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={close}
                  aria-label="Close Toy Box"
                  className="grid h-9 w-9 place-items-center rounded-full bg-ink text-bone transition-transform hover:rotate-90"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
              {reserved ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <CheckCircle2 className="h-14 w-14 text-sage-deep" />
                  <h3 className="display-md mt-4">Your box is packed.</h3>
                  <p className="mt-3 max-w-xs text-ink-soft">
                    This is a demo reservation. Nothing was charged and nothing was sent,
                    because checkout isn&rsquo;t live yet. When it is, this is where it begins.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      clearBox();
                      setReserved(false);
                      setOpen(false);
                    }}
                    className="mt-6 rounded-full bg-clay px-6 py-3 font-display font-bold text-bone shadow-[0_5px_0_0_var(--color-clay-deep)] transition-transform hover:translate-y-0.5"
                  >
                    Start a new box
                  </button>
                </div>
              ) : lines.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="grid h-28 w-28 place-items-center rounded-full bg-mustard/30">
                    <ChestIcon open className="h-20 w-[5.5rem]" />
                  </div>
                  <h3 className="display-md mt-5">Nothing in here yet.</h3>
                  <p className="mt-2 max-w-[17rem] text-ink-soft">
                    Drag a toy onto the chest, or press the plus button on any toy.
                  </p>
                  <TLink
                    href="/toys"
                    onClick={close}
                    className="mt-6 rounded-full bg-ink px-6 py-3 font-display font-bold text-bone transition-transform hover:scale-105"
                  >
                    Browse the shelf
                  </TLink>
                </div>
              ) : (
                <>
                  <ul className="space-y-3">
                    <AnimatePresence initial={false}>
                      {lines.map(({ toy, quantity }) => (
                        <motion.li
                          key={toy.id}
                          layout
                          initial={{ opacity: 0, y: 12, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, x: 40, scale: 0.94 }}
                          transition={{ type: "spring", stiffness: 340, damping: 28 }}
                          className="flex items-center gap-3 rounded-3xl bg-bone p-3 shadow-paper"
                        >
                          <div
                            className={cn(
                              "relative h-20 w-20 shrink-0 overflow-hidden",
                              SHAPE_CLASS[toy.shape]
                            )}
                            style={{ backgroundColor: toy.tintHex }}
                          >
                            <Image
                              src={toy.image}
                              alt=""
                              fill
                              sizes="80px"
                              className="object-cover mix-blend-multiply"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <TLink
                              href={`/toys/${toy.slug}`}
                              onClick={close}
                              className="block truncate font-display font-bold leading-tight hover:underline"
                            >
                              {toy.name}
                            </TLink>
                            <p className="story-voice text-lg leading-tight text-ink-soft">
                              {toy.character.name} · {toy.ageLabel}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                              <div className="flex items-center gap-1 rounded-full bg-ink/8 p-0.5">
                                <button
                                  type="button"
                                  onClick={() => changeQuantity(toy.id, -1)}
                                  aria-label={`One fewer ${toy.name}`}
                                  className="grid h-7 w-7 place-items-center rounded-full transition-colors hover:bg-ink hover:text-bone"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-5 text-center font-display text-sm font-bold" aria-live="polite">
                                  {quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => changeQuantity(toy.id, 1)}
                                  aria-label={`One more ${toy.name}`}
                                  className="grid h-7 w-7 place-items-center rounded-full transition-colors hover:bg-ink hover:text-bone"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <span className="font-display font-extrabold">
                                {formatAmount(
                                  toy.priceUSD * quantity,
                                  toy.pricePKR * quantity,
                                  currency
                                )}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromBox(toy.id)}
                            aria-label={`Remove ${toy.name}`}
                            className="self-start rounded-full p-1.5 text-ink/40 transition-colors hover:bg-clay/15 hover:text-clay-deep"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>

                  {/* pack-3 saving */}
                  <div className="mt-5 rounded-3xl bg-sage/35 p-4">
                    <div className="flex items-center justify-between font-display text-sm font-bold">
                      <span>Pack three, save 10%</span>
                      <span className="text-sage-deep">
                        {summary.toysToDiscount === 0 ? "Unlocked" : `${progress}/${BUNDLE_THRESHOLD}`}
                      </span>
                    </div>
                    <div className="mt-2 flex gap-1.5">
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
                    <p className="mt-2 text-xs text-ink-soft">
                      Demo pricing carried over from the prototype.
                    </p>
                  </div>

                  {/* what the box invites */}
                  {summary.skills.length > 0 && (
                    <div className="mt-5">
                      <p className="eyebrow text-ink-soft">What this box invites</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {summary.skills.map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-bone px-3 py-1 text-xs font-semibold shadow-paper"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* gift */}
                  <div className="mt-5 rounded-3xl bg-bone p-4 shadow-paper">
                    <label className="flex cursor-pointer items-center justify-between gap-3">
                      <span className="flex items-center gap-2.5 font-display font-bold">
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
                        className="relative h-7 w-12 rounded-full bg-ink/15 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-bone after:shadow after:transition-transform peer-checked:bg-clay peer-checked:after:translate-x-5 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-clay"
                      />
                    </label>
                    {giftWrap && (
                      <div className="mt-3">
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
                        <p className="mt-1 text-right text-xs text-ink-soft">
                          {giftNote.length}/160
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {!reserved && lines.length > 0 && (
              <div className="border-t border-ink/10 bg-bone px-5 pb-5 pt-4">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-ink-soft">
                    <dt>Subtotal</dt>
                    <dd>{formatAmount(summary.subtotalUSD, summary.subtotalPKR, currency)}</dd>
                  </div>
                  {summary.discountUSD > 0 && (
                    <div className="flex justify-between font-semibold text-sage-deep">
                      <dt>Pack saving (10%)</dt>
                      <dd>
                        −{formatAmount(summary.discountUSD, summary.discountPKR, currency)}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between pt-1.5 font-display text-xl font-extrabold">
                    <dt>Total</dt>
                    <dd>{formatAmount(summary.totalUSD, summary.totalPKR, currency)}</dd>
                  </div>
                </dl>
                <button
                  type="button"
                  onClick={reserve}
                  className="mt-4 h-14 w-full rounded-full bg-clay font-display text-base font-bold text-bone shadow-[0_6px_0_0_var(--color-clay-deep)] transition-all hover:translate-y-[3px] hover:shadow-[0_3px_0_0_var(--color-clay-deep)] active:translate-y-[6px] active:shadow-none"
                >
                  Reserve my Toy Box
                </button>
                <p className="mt-3 text-center text-xs text-ink-soft">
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

