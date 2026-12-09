"use client";

/* Shared pieces of the storybook hero: the same paper-cut sky, clouds and letter tiles, with no GSAP in them,
   so the shop's home page can wear the hero without downloading the story's animation library. */

import { forceWebGL, useFlatReason } from "@/hooks/useWebGL";

const TILE_COLORS = ["bg-clay text-bone", "bg-mustard text-ink", "bg-sage text-bone", "bg-sky-deep text-bone", "bg-blush text-ink", "bg-clay text-bone", "bg-mustard text-ink"];

/** The same word, as flat paper tiles — used when WebGL isn't available. */
export function TileFallback({ right = false }: { right?: boolean }) {
  const reason = useFlatReason();
  return (
    // `right`: the words of the shop are on the left on wide screens, so the tiles keep to the right-hand half (like the 3D blocks)
    <div className={`absolute inset-0 flex flex-col items-center justify-center ${right ? "split:left-[46%]" : ""}`}>
      <div aria-hidden="true" className={`flex flex-wrap items-center justify-center gap-2 px-6 sm:gap-3 ${right ? "max-w-[34rem] split:max-w-[30rem]" : ""}`}>
        {"ToyTale".split("").map((ch, i) => (
          <span
            key={i}
            className={`grid h-16 w-16 place-items-center rounded-2xl font-display text-4xl font-extrabold shadow-paper sm:h-24 sm:w-24 sm:text-6xl ${TILE_COLORS[i]} ${i === 3 ? "ml-4" : ""}`}
            style={{ transform: `rotate(${[-4, 3, -2, 4, -3, 2, -4][i]}deg)` }}
          >
            {ch}
          </span>
        ))}
      </div>
      {/* the page chose flat pictures for this device; the visitor can still ask for the 3D one */}
      {(reason === "constrained" || reason === "software") && (
        <button type="button" onClick={forceWebGL} className="pointer-events-auto relative z-20 mt-5 rounded-full bg-bone/80 px-4 py-2 font-display text-sm font-bold text-ink underline-offset-4 shadow-paper hover:underline">
          Try the 3D version
        </button>
      )}
    </div>
  );
}

export function Cloud({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 200 100" className={className} style={style} aria-hidden="true">
      <g fill="#fbf7ee">
        <rect x="6" y="46" width="188" height="44" rx="22" />
        <circle cx="62" cy="46" r="30" />
        <circle cx="112" cy="36" r="38" />
        <circle cx="158" cy="50" r="26" />
      </g>
    </svg>
  );
}

/** Three layers of paper hills along the bottom edge. `layerProps` lets a page hang its own motion on each layer. */
export function PaperHills({ layer }: { layer?: (i: number) => React.HTMLAttributes<SVGSVGElement> & { [k: `data-${string}`]: string | undefined } }) {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[clamp(8rem,22svh,15rem)]">
      <svg viewBox="0 0 1600 468" preserveAspectRatio="none" className="absolute inset-0 h-full w-full will-change-transform" aria-hidden="true" {...layer?.(0)}>
        <path d="M0 120C220 40 420 60 640 130S1000 190 1220 110 1480 50 1600 100V468H0Z" fill="#9dbfd6" />
      </svg>
      <svg
        viewBox="0 0 1600 468"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full will-change-transform"
        style={{ filter: "drop-shadow(0 -8px 12px rgba(27,39,66,0.18))" }}
        aria-hidden="true"
        {...layer?.(1)}
      >
        <path d="M0 150C200 80 380 100 560 145S900 195 1100 135 1440 100 1600 140V468H0Z" fill="#8aab94" />
        <g fill="#3f6b57">
          <g className="hidden split:inline">
            <rect x="254" y="96" width="9" height="32" rx="3" />
            <circle cx="258" cy="84" r="26" />
          </g>
          <rect x="1250" y="104" width="9" height="30" rx="3" />
          <circle cx="1254" cy="94" r="21" />
          <rect x="1334" y="112" width="8" height="26" rx="3" />
          <circle cx="1338" cy="104" r="17" />
        </g>
      </svg>
      <svg
        viewBox="0 0 1600 468"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full will-change-transform"
        style={{ filter: "drop-shadow(0 -10px 14px rgba(17,26,48,0.3))" }}
        aria-hidden="true"
        {...layer?.(2)}
      >
        <path d="M0 190C220 140 440 150 660 184S1040 215 1280 160 1500 140 1600 158V468H0Z" fill="#3f6b57" />
        <path d="M0 330C260 296 520 322 800 350S1320 358 1600 328V468H0Z" fill="#2f5545" />
      </svg>
    </div>
  );
}
