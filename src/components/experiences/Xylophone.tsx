"use client";

import { useRef, useState } from "react";
import { playXylophoneNote } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useToyBoxStore } from "@/store/useToyBoxStore";

const KEYS = [
  { r: 188, c: "#8fae9a", note: "C" },
  { r: 242, c: "#c76a4d", note: "D" },
  { r: 296, c: "#dfa63c", note: "E" },
  { r: 350, c: "#efe3cb", note: "G" },
  { r: 404, c: "#9bbdd3", note: "A" },
];
const TUNE = [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 4, 2, 0];

/** Bow's arches as keys. Tap, slide a finger across them, or let her play a tune. */
export function Xylophone({ className }: { className?: string }) {
  const [hit, setHit] = useState<{ i: number; n: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const counter = useRef(0);
  const timers = useRef<number[]>([]);

  const strike = (i: number) => {
    counter.current += 1;
    setHit({ i, n: counter.current });
    playXylophoneNote(i, useToyBoxStore.getState().soundEnabled);
  };

  const playTune = () => {
    if (playing) return;
    setPlaying(true);
    TUNE.forEach((k, step) => {
      timers.current.push(window.setTimeout(() => strike(k), step * 360));
    });
    timers.current.push(window.setTimeout(() => setPlaying(false), TUNE.length * 360));
  };

  return (
    <div className={cn("flex h-full flex-col items-center justify-between gap-4", className)}>
      <div className="flex min-h-0 w-full flex-1 items-center justify-center"><svg viewBox="-34 140 868 360" className="w-full max-w-[34rem] select-none touch-manipulation" role="group" aria-label="Rainbow xylophone">
        <ellipse cx="400" cy="472" rx="410" ry="16" fill="rgba(17,26,48,0.16)" />
        {[...KEYS].reverse().map((k) => {
          const i = KEYS.indexOf(k);
          const active = hit?.i === i;
          return (
            <g key={k.r}>
              <path
                key={active ? hit?.n : "idle"}
                d={`M${400 - k.r} 466A${k.r} ${k.r} 0 0 1 ${400 + k.r} 466`}
                fill="none"
                stroke={k.c}
                strokeWidth="50"
                strokeLinecap="butt"
                style={{
                  transformBox: "fill-box",
                  transformOrigin: "50% 100%",
                  animation: active ? "xylo-hit 0.55s var(--ease-spring)" : undefined,
                }}
              />
              {/* generous invisible hit area */}
              <path
                d={`M${400 - k.r} 466A${k.r} ${k.r} 0 0 1 ${400 + k.r} 466`}
                fill="none"
                stroke="transparent"
                strokeWidth="54"
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Play note ${k.note}`}
                data-cursor="Tap"
                onPointerDown={() => strike(i)}
                onPointerEnter={(e) => e.buttons === 1 && strike(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    strike(i);
                  }
                }}
              />
            </g>
          );
        })}
        {hit && (
          <text
            key={hit.n}
            x={400 - KEYS[hit.i].r + 4 + hit.i * 50}
            y="170"
            fontSize="46"
            fill="#fbf7ee"
            fontFamily="var(--font-display)"
            fontWeight="800"
            style={{ animation: "note-float 1.2s ease-out forwards" }}
          >
            ♪
          </text>
        )}
      </svg></div>
      <button
        type="button"
        onClick={playTune}
        disabled={playing}
        className="rounded-full bg-ink px-6 py-3 font-display font-bold text-bone shadow-[0_5px_0_0_var(--color-ink-deep)] transition-transform hover:translate-y-0.5 disabled:opacity-60"
      >
        {playing ? "Bow is playing…" : "Play me a tune"}
      </button>
    </div>
  );
}
