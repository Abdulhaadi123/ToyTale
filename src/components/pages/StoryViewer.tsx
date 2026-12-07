"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { TOY_CATALOG, chapterById } from "@/data/toys";
import { formatPKR } from "@/lib/format";
import { trapFocus } from "@/lib/focus";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { productOf } from "@/data/catalog";
import { AddButton } from "@/components/cart/AddButton";
import { ProductMedia } from "@/components/product/ProductMedia";
import { LogoMark } from "@/components/ui/Logo";
import { TLink } from "@/components/shell/Transition";

const FRAME_MS = 5600;
const COUNT = TOY_CATALOG.length;
const TOTAL = COUNT + 2; // cover + one frame per toy + outro

/**
 * Story mode: a tap-through, Instagram-style walk along the shelf. Tap the right side to
 * go on and the left to go back, hold to pause, swipe down to leave. Everything inside the
 * frame is sized from the frame itself (container units), so it composes the same on a
 * phone, a laptop and a tall monitor.
 */
export function StoryViewer({ onClose, startAt = 0 }: { onClose: () => void; startAt?: number }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(Math.min(Math.max(startAt, 0), TOTAL - 1));
  const [holdPaused, setHoldPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const paused = holdPaused || userPaused || reduce;

  const rootRef = useRef<HTMLDivElement>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const elapsed = useRef(0);
  const gesture = useRef<{ x: number; y: number; hold: number | null; held: boolean } | null>(null);

  const next = useCallback(() => {
    if (index >= TOTAL - 1) onClose();
    else setIndex(index + 1);
  }, [index, onClose]);
  const prev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  // lock the page, move focus in, hand it back on the way out
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    lockScroll();
    const t = window.setTimeout(() => rootRef.current?.focus({ preventScroll: true }), 60);
    return () => {
      window.clearTimeout(t);
      unlockScroll();
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " " && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) {
        e.preventDefault();
        setUserPaused((p) => !p);
      } else if (e.key === "Tab" && rootRef.current) trapFocus(e, rootRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, onClose, prev]);

  // a fresh frame starts from an empty bar; the ones before it are full
  useEffect(() => {
    elapsed.current = 0;
    bars.current.forEach((el, i) => {
      if (el) el.style.transform = `scaleX(${i < index ? 1 : 0})`;
    });
  }, [index]);

  // the clock: fills the active bar, moves on when it is full, stands still while paused
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - last;
      last = now;
      const p = Math.min(1, elapsed.current / FRAME_MS);
      const bar = bars.current[index];
      if (bar) bar.style.transform = `scaleX(${p})`;
      if (p >= 1) {
        next();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, index, next]);

  /* ----------------------------------------------------------- gestures */
  const endGesture = () => {
    const g = gesture.current;
    if (g?.hold) window.clearTimeout(g.hold);
    gesture.current = null;
    setHoldPaused(false);
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const g = { x: e.clientX, y: e.clientY, hold: null as number | null, held: false };
    g.hold = window.setTimeout(() => {
      g.held = true;
      setHoldPaused(true);
    }, 240);
    gesture.current = g;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    endGesture();
    if (dy > 110 && dy > Math.abs(dx) * 1.4) return onClose();
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.4) return dx < 0 ? next() : prev();
    if (g.held || Math.hypot(dx, dy) > 14) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.3) prev();
    else next();
  };

  const toy = index >= 1 && index <= COUNT ? TOY_CATALOG[index - 1] : null;
  const upcoming = index >= 0 && index < COUNT ? TOY_CATALOG[index] : null; // the toy after this frame
  const dark = !toy;
  const bg = toy ? toy.tintHex : "#1b2742";
  const ink = dark ? "text-bone" : "text-ink";

  return (
    <motion.div
      ref={rootRef}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-ink-deep/92 outline-none backdrop-blur-sm sm:gap-6 sm:p-6"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="ToyTale story: six toys"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <button
        type="button"
        onClick={prev}
        disabled={index === 0}
        aria-label="Previous frame"
        className="hidden h-12 w-12 shrink-0 place-items-center rounded-full bg-bone/12 text-bone transition-colors hover:bg-bone hover:text-ink disabled:opacity-30 disabled:hover:bg-bone/12 disabled:hover:text-bone sm:grid"
      >
        <ChevronLeft className="h-6 w-6" />
      </button>

      <motion.div
        initial={{ scale: 0.94, y: 24 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.94, y: 24 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="relative h-full w-full overflow-hidden transition-colors duration-500 sm:h-[min(100%,58rem)] sm:w-auto sm:aspect-[9/16] sm:rounded-[2rem] sm:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)]"
        style={{ backgroundColor: bg, containerType: "size" }}
      >
        {/* progress */}
        <div
          className="absolute inset-x-[4cqw] top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex gap-[1.2cqw]"
          role="progressbar"
          aria-label="Story progress"
          aria-valuemin={1}
          aria-valuemax={TOTAL}
          aria-valuenow={index + 1}
        >
          {Array.from({ length: TOTAL }).map((_, i) => (
            <span
              key={i}
              className={cn("h-1 flex-1 overflow-hidden rounded-full", dark ? "bg-bone/25" : "bg-ink/15")}
            >
              <span
                ref={(el) => {
                  bars.current[i] = el;
                }}
                className={cn("block h-full origin-left rounded-full", dark ? "bg-bone" : "bg-ink")}
                style={{ transform: `scaleX(${i < index ? 1 : 0})` }}
              />
            </span>
          ))}
        </div>

        {/* who's talking */}
        <div className={cn("absolute inset-x-[4cqw] top-[max(1.6rem,calc(env(safe-area-inset-top)+0.85rem))] z-30 flex items-center justify-between", ink)}>
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-bone shadow-paper">
              <LogoMark className="h-6" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block font-display text-sm font-extrabold">ToyTale</span>
              <span className="block truncate text-xs opacity-70">
                {toy ? `${chapterById(toy.ageGroup).collection} · No. ${toy.no}` : "The Shelf · a story in six toys"}
              </span>
            </span>
          </div>
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? "Play story" : "Pause story"}
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/10"
            >
              {userPaused ? <Play className="h-[1.1rem] w-[1.1rem]" /> : <Pause className="h-[1.1rem] w-[1.1rem]" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close story"
              className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* hold-to-pause feedback */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-1/2 top-[22cqh] z-30 -translate-x-1/2 rounded-full bg-ink/80 px-4 py-2 font-display text-xs font-bold tracking-wider text-bone transition-opacity duration-200",
            holdPaused ? "opacity-100" : "opacity-0"
          )}
        >
          PAUSED
        </div>

        {/* tap, hold and swipe surface (keyboard users have the arrows) */}
        <div
          className="absolute inset-0 z-10 cursor-pointer touch-none"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={endGesture}
          aria-hidden="true"
        />

        {/* the frame */}
        <div
          key={index}
          className={cn("fade-up pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center", ink)}
          style={{ padding: "max(4.6rem, 13cqh) 7cqw max(6.4rem, 17cqh)" }}
        >
          {index === 0 && (
            <>
              <ul className="grid w-[74cqw] grid-cols-3 gap-[3cqw]" aria-hidden="true">
                {TOY_CATALOG.map((t) => (
                  <li key={t.id}>
                    <ProductMedia product={productOf(t)} sizes="120px" className="rounded-[4.5cqw]" shapeScale={0.92} />
                  </li>
                ))}
              </ul>
              <h2 className="display-lg mt-[5.5cqh]" style={{ ["--fs" as string]: "min(11.5cqw, 6.2cqh)" }}>
                A story in six toys.
              </h2>
              <p className="story-voice mt-[1.8cqh] text-sky" style={{ fontSize: "min(6.2cqw, 3.2cqh)", lineHeight: 1.3 }}>
                Tap to turn the page. Hold to pause.
              </p>
            </>
          )}

          {toy && (
            <>
              <p className="eyebrow flex items-center gap-2" style={{ fontSize: "min(3.4cqw, 1.8cqh)" }}>
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: toy.accentHex }} />
                Ages {toy.ageLabel}
              </p>
              <div
                className="mt-[2.2cqh] w-[min(64cqw,36cqh)]"
                style={{ animation: reduce ? undefined : `story-zoom ${FRAME_MS}ms ease-out forwards`, animationPlayState: paused ? "paused" : "running" }}
              >
                <ProductMedia
                  product={productOf(toy)}
                  sizes="(min-width: 640px) 320px, 70vw"
                  eager
                  className="rounded-[6cqw] shadow-lift"
                />
              </div>
              <h2 className="display-xl mt-[2.6cqh]" style={{ ["--fs" as string]: "min(17cqw, 8.6cqh)", lineHeight: 0.98 }}>
                {toy.character.name}
              </h2>
              <p className="story-voice mt-[0.8cqh]" style={{ fontSize: "min(6.4cqw, 3.3cqh)", lineHeight: 1.2 }}>
                {toy.character.role}
              </p>
              <p
                className="mt-[2.2cqh] max-w-[78cqw] rounded-[4cqw] bg-bone/85 px-[5cqw] py-[1.6cqh] font-display font-bold shadow-paper"
                style={{ fontSize: "min(4.7cqw, 2.4cqh)", lineHeight: 1.3 }}
              >
                “{toy.character.catchphrase}”
              </p>
            </>
          )}

          {index === TOTAL - 1 && (
            <>
              <ul className="mb-[5cqh] flex justify-center gap-[2.2cqw]" aria-hidden="true">
                {TOY_CATALOG.map((t) => (
                  <li key={t.id} className="w-[11cqw]">
                    <ProductMedia product={productOf(t)} sizes="80px" className="rounded-full" shapeScale={0.9} />
                  </li>
                ))}
              </ul>
              <h2 className="display-lg" style={{ ["--fs" as string]: "min(14cqw, 7.4cqh)" }}>
                Your move.
              </h2>
              <p className="story-voice mt-[1.8cqh] text-sky" style={{ fontSize: "min(6.4cqw, 3.3cqh)", lineHeight: 1.3 }}>
                Every toy is a first line.
              </p>
            </>
          )}
        </div>

        {/* bottom actions */}
        <div
          className="absolute inset-x-0 bottom-0 z-30 px-[6cqw] pt-4"
          style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
        >
          {toy && (
            <div className="grid grid-cols-2 gap-3">
              <TLink
                href={`/product/${toy.slug}`}
                onClick={onClose}
                className="inline-flex h-12 items-center justify-center rounded-full px-3 text-center font-display text-sm font-bold text-ink ring-2 ring-inset ring-ink/25 transition-colors hover:bg-ink hover:text-bone"
              >
                Meet {toy.character.name}
              </TLink>
              <AddButton
                product={productOf(toy)}
                variant="pill"
                label={`Add · ${formatPKR(productOf(toy).salePrice ?? productOf(toy).price)}`}
                className="h-12 w-full justify-center px-3"
              />
            </div>
          )}
          {index === 0 && (
            <p className="pb-1 text-center text-xs font-semibold tracking-wide text-bone/60">
              Tap the right side to start
            </p>
          )}
          {index === TOTAL - 1 && (
            <div className="flex flex-col gap-3">
              <TLink
                href="/shop"
                onClick={onClose}
                className="inline-flex h-12 items-center justify-center rounded-full bg-mustard font-display text-sm font-extrabold text-ink"
              >
                Explore the shelf
              </TLink>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-12 items-center justify-center rounded-full font-display text-sm font-bold text-bone ring-2 ring-inset ring-bone/30 transition-colors hover:bg-bone hover:text-ink"
              >
                Back to the picture book
              </button>
            </div>
          )}
        </div>

        {/* warm up the next picture so the tap never waits */}
        {upcoming && index + 1 <= COUNT && (
          <div className="sr-only" aria-hidden="true">
            <ProductMedia product={productOf(TOY_CATALOG[Math.min(index, COUNT - 1)])} sizes="320px" eager />
          </div>
        )}
      </motion.div>

      <button
        type="button"
        onClick={next}
        aria-label={index === TOTAL - 1 ? "Close story" : "Next frame"}
        className="hidden h-12 w-12 shrink-0 place-items-center rounded-full bg-bone/12 text-bone transition-colors hover:bg-bone hover:text-ink sm:grid"
      >
        <ChevronRight className="h-6 w-6" />
      </button>
    </motion.div>
  );
}
