"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { STORY_FRAMES } from "@/data/about";
import { PRODUCT_BY_ID } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { trapFocus } from "@/lib/focus";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { ProductArt } from "@/components/product/art";
import { ProductMedia } from "@/components/product/ProductMedia";
import { LogoMark } from "@/components/ui/Logo";
import { TLink } from "@/components/shell/Transition";

const FRAME_MS = 6400;
const TOTAL = STORY_FRAMES.length;

/**
 * Story mode for the About page: a full-screen, tap-through telling of the brand story, like the stories
 * you flick through on a phone. Tap the right side to go on and the left to go back, hold to pause,
 * swipe down (or press Esc) to leave. Everything inside the frame is sized from the frame itself, so it
 * composes the same on a phone, a laptop and a tall monitor.
 */
export function BrandStoryMode({ onClose, startAt = 0 }: { onClose: () => void; startAt?: number }) {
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

  const f = STORY_FRAMES[index];
  const ink = f.dark ? "text-bone" : "text-ink";

  return (
    <motion.div
      ref={rootRef}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-ink-deep/92 outline-none backdrop-blur-sm sm:gap-6 sm:p-6"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="The ToyTale story, in story mode"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <button type="button" onClick={prev} disabled={index === 0} aria-label="Previous frame" className="hidden h-12 w-12 shrink-0 place-items-center rounded-full bg-bone/12 text-bone transition-colors hover:bg-bone hover:text-ink disabled:opacity-30 disabled:hover:bg-bone/12 disabled:hover:text-bone sm:grid">
        <ChevronLeft className="h-6 w-6" />
      </button>

      <motion.div
        initial={{ scale: 0.94, y: 24 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.94, y: 24 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="relative h-full w-full overflow-hidden transition-colors duration-500 sm:aspect-[9/16] sm:h-[min(100%,58rem)] sm:w-auto sm:rounded-[2rem] sm:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)]"
        style={{ backgroundColor: f.bg, containerType: "size" }}
      >
        {/* progress */}
        <div className="absolute inset-x-[4cqw] top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex gap-[1cqw]" role="progressbar" aria-label="Story progress" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={index + 1}>
          {STORY_FRAMES.map((fr, i) => (
            <span key={fr.id} className={cn("h-1 flex-1 overflow-hidden rounded-full", f.dark ? "bg-bone/25" : "bg-ink/15")}>
              <span
                ref={(el) => {
                  bars.current[i] = el;
                }}
                className={cn("block h-full origin-left rounded-full", f.dark ? "bg-bone" : "bg-ink")}
                style={{ transform: `scaleX(${i < index ? 1 : 0})` }}
              />
            </span>
          ))}
        </div>

        {/* who is talking */}
        <div className={cn("absolute inset-x-[4cqw] top-[max(1.6rem,calc(env(safe-area-inset-top)+0.85rem))] z-30 flex items-center justify-between", ink)}>
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-bone shadow-paper">
              <LogoMark className="h-6" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block font-display text-sm font-extrabold">ToyTale</span>
              <span className="block truncate text-xs opacity-70">Our story · {index + 1} of {TOTAL}</span>
            </span>
          </div>
          <div className="flex items-center">
            <button type="button" onClick={() => setUserPaused((p) => !p)} aria-label={userPaused ? "Play story" : "Pause story"} className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/10">
              {userPaused ? <Play className="h-[1.1rem] w-[1.1rem]" /> : <Pause className="h-[1.1rem] w-[1.1rem]" />}
            </button>
            <button type="button" onClick={onClose} aria-label="Close story mode" className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/10">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div aria-hidden="true" className={cn("pointer-events-none absolute left-1/2 top-[22cqh] z-30 -translate-x-1/2 rounded-full bg-ink/80 px-4 py-2 font-display text-xs font-bold tracking-wider text-bone transition-opacity duration-200", holdPaused ? "opacity-100" : "opacity-0")}>PAUSED</div>

        {/* tap, hold and swipe surface (keyboard users have the arrows) */}
        <div className="absolute inset-0 z-10 cursor-pointer touch-none" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={endGesture} aria-hidden="true" />

        {/* the frame */}
        <div key={f.id} className={cn("fade-up pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center", ink)} style={{ padding: "max(4.6rem, 13cqh) 8cqw max(6.6rem, 18cqh)" }}>
          {f.photos && (
            <ul className="mb-[4.5cqh] grid w-[76cqw] grid-cols-3 gap-[3cqw]" aria-hidden="true">
              {f.photos.map((id) => {
                const p = PRODUCT_BY_ID[id];
                return p ? (
                  <li key={id}>
                    <ProductMedia product={p} sizes="140px" eager className="rounded-[4.5cqw]" shapeScale={0.92} />
                  </li>
                ) : null;
              })}
            </ul>
          )}
          {f.art && (
            <div
              className="mb-[3.4cqh] grid w-[min(62cqw,34cqh)] place-items-center rounded-full bg-bone/55 p-[5cqw] shadow-paper"
              style={{ aspectRatio: "1", animation: reduce ? undefined : `story-zoom ${FRAME_MS}ms ease-out forwards`, animationPlayState: paused ? "paused" : "running" }}
              aria-hidden="true"
            >
              <ProductArt art={f.art.kind} palette={f.art.palette} />
            </div>
          )}
          <p className="eyebrow" style={{ fontSize: "min(3.3cqw, 1.7cqh)" }}>{f.kicker}</p>
          <h2 className="display-xl mt-[1.6cqh]" style={{ ["--fs" as string]: f.id === "cover" || f.title.length > 24 ? "min(11.5cqw, 5.8cqh)" : "min(15cqw, 7.6cqh)", lineHeight: 1 }}>
            {f.title}
          </h2>
          {f.text && (
            <p className={cn("story-voice mt-[2.2cqh] max-w-[80cqw]", f.dark ? "text-sky" : "text-ink/80")} style={{ fontSize: "min(5.6cqw, 2.9cqh)", lineHeight: 1.32 }}>
              {f.text}
            </p>
          )}
          {f.lines && (
            <ol className="mt-[3cqh] w-[82cqw] space-y-[1.6cqh] text-left">
              {f.lines.map((line, i) => (
                <li key={line} className="flex gap-[3cqw] rounded-[3cqw] bg-bone/10 px-[4cqw] py-[1.5cqh] font-display font-bold" style={{ fontSize: "min(4.4cqw, 2.3cqh)", lineHeight: 1.25 }}>
                  <span className="text-mustard">{String(i + 1).padStart(2, "0")}</span>
                  {line}
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* bottom actions */}
        <div className="absolute inset-x-0 bottom-0 z-30 px-[6cqw] pt-4" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
          {f.cta ? (
            <TLink
              href={f.cta.href}
              onClick={onClose}
              className={cn("flex h-14 items-center justify-center rounded-full font-display text-base font-bold transition-transform hover:scale-[1.02]", f.dark ? "bg-mustard text-ink" : "bg-ink text-bone")}
            >
              {f.cta.label}
            </TLink>
          ) : (
            <p className={cn("text-center text-xs opacity-60", ink)} aria-hidden="true">
              Tap to continue
            </p>
          )}
        </div>
      </motion.div>

      <button type="button" onClick={next} aria-label={index >= TOTAL - 1 ? "Close story mode" : "Next frame"} className="hidden h-12 w-12 shrink-0 place-items-center rounded-full bg-bone/12 text-bone transition-colors hover:bg-bone hover:text-ink sm:grid">
        <ChevronRight className="h-6 w-6" />
      </button>
    </motion.div>
  );
}
