"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Pause, Play, X } from "lucide-react";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { SHAPE_CLASS } from "@/lib/shapes";
import { TOY_CATALOG } from "@/data/toys";
import { useCurrency } from "@/store/useToyBoxStore";
import { formatToyPrice } from "@/lib/currency";
import { AddButton } from "@/components/cart/AddButton";
import { LogoMark } from "@/components/ui/Logo";
import { TLink } from "@/components/shell/Transition";

const FRAME_MS = 5200;
const TOTAL = TOY_CATALOG.length + 2; // intro + toys + outro

/**
 * Instagram-style tap-through: progress bars on top, tap the right side to move
 * on, the left to go back, hold to pause. Each frame is one toy.
 */
export function StoryViewer({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const currency = useCurrency();

  const next = useCallback(() => {
    setIndex((i) => {
      if (i >= TOTAL - 1) {
        onClose();
        return i;
      }
      return i + 1;
    });
  }, [onClose]);
  const prev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  useEffect(() => {
    lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [next, onClose, prev]);

  const toy = index >= 1 && index <= TOY_CATALOG.length ? TOY_CATALOG[index - 1] : null;
  const bg = toy ? toy.tintHex : "#1b2742";

  const onPointerDown = () => {
    held.current = false;
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 220);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    if (held.current) {
      setPaused(false);
      held.current = false;
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.32) prev();
    else next();
  };

  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-center bg-ink-deep/92 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="ToyTale story: six toys"
    >
      <div
        className="relative flex h-[min(94svh,56rem)] w-[min(100%,calc(min(94svh,56rem)*9/16))] flex-col overflow-hidden rounded-[2rem] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)] transition-colors duration-500"
        style={{ backgroundColor: bg }}
      >
        {/* progress bars */}
        <div className="absolute inset-x-3 top-3 z-20 flex gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL }).map((_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: toy ? "rgba(27,39,66,0.18)" : "rgba(251,247,238,0.25)" }}>
              <span
                key={i === index ? `active-${index}` : i}
                className="block h-full origin-left rounded-full"
                style={{
                  backgroundColor: toy ? "#1b2742" : "#fbf7ee",
                  width: i < index ? "100%" : i === index ? "100%" : "0%",
                  transform: i === index ? "scaleX(0)" : undefined,
                  animation: i === index ? `story-progress ${FRAME_MS}ms linear forwards` : undefined,
                  animationPlayState: paused ? "paused" : "running",
                }}
                onAnimationEnd={i === index ? next : undefined}
              />
            </span>
          ))}
        </div>

        {/* header */}
        <div className="absolute inset-x-0 top-7 z-20 flex items-center justify-between px-4">
          <div className={`flex items-center gap-2 ${toy ? "text-ink" : "text-bone"}`}>
            <LogoMark className="h-7" />
            <span className="font-display text-sm font-extrabold">ToyTale</span>
            <span className="text-xs opacity-60">· The Shelf</span>
          </div>
          <div className={`flex items-center gap-1 ${toy ? "text-ink" : "text-bone"}`}>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play story" : "Pause story"}
              className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/10"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
            <button type="button" onClick={onClose} aria-label="Close story" className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/10">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* tap surface */}
        <div
          className="absolute inset-0 z-10 cursor-pointer"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerLeave={() => {
            if (holdTimer.current) window.clearTimeout(holdTimer.current);
            if (held.current) {
              held.current = false;
              setPaused(false);
            }
          }}
          aria-hidden="true"
        />

        {/* frames */}
        <div key={index} className="fade-up relative z-0 flex flex-1 flex-col items-center justify-center px-7 pb-6 pt-20 text-center">
          {index === 0 && (
            <div className="text-bone">
              <LogoMark className="mx-auto h-24" />
              <h2 className="display-lg mt-6">A story in six toys.</h2>
              <p className="story-voice mt-4 text-[1.6rem] text-sky">Tap to turn the page. Hold to pause.</p>
            </div>
          )}
          {toy && (
            <div className="flex w-full flex-col items-center text-ink">
              <p className="eyebrow" style={{ color: toy.accentHex }}>
                No. {toy.no} · Ages {toy.ageLabel}
              </p>
              <div
                className={`relative my-4 aspect-square w-[72%] max-w-[17rem] overflow-hidden border-[6px] border-bone shadow-lift ${SHAPE_CLASS[toy.shape]}`}
                style={{ backgroundColor: toy.tintHex }}
              >
                <Image src={toy.image} alt={`${toy.name}, photographed`} fill sizes="280px" priority className="object-cover mix-blend-multiply" />
              </div>
              <h2 className="display-xl" style={{ fontSize: "clamp(3.4rem, 15vw, 5.6rem)" }}>
                {toy.character.name}
              </h2>
              <p className="story-voice mt-1 text-[1.5rem] leading-tight">{toy.character.role}</p>
              <p className="mt-3 max-w-[16rem] rounded-2xl bg-bone/80 px-4 py-2.5 font-display text-base font-bold leading-snug">
                “{toy.character.catchphrase}”
              </p>
              <p className="mt-3 text-sm text-ink/70">{toy.name} · {formatToyPrice(toy, currency)}</p>
              <div className="relative z-30 mt-4 flex items-center gap-2">
                <AddButton toy={toy} variant="pill" />
                <TLink
                  href={`/toys/${toy.slug}`}
                  onClick={onClose}
                  className="inline-flex h-11 items-center rounded-full px-5 font-display text-sm font-bold ring-2 ring-ink/25 hover:bg-ink hover:text-bone"
                >
                  Meet {toy.character.name}
                </TLink>
              </div>
            </div>
          )}
          {index === TOTAL - 1 && (
            <div className="text-bone">
              <h2 className="display-lg">Your move.</h2>
              <p className="story-voice mt-4 text-[1.6rem] text-sky">Every toy is a first line.</p>
              <div className="relative z-30 mt-8 flex flex-col gap-3">
                <TLink href="/toys" onClick={onClose} className="rounded-full bg-mustard px-7 py-3.5 font-display font-extrabold text-ink">
                  Explore the shelf
                </TLink>
                <button type="button" onClick={onClose} className="rounded-full px-7 py-3.5 font-display font-bold ring-2 ring-bone/30">
                  Back to the picture book
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
