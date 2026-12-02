"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { playLaunch, playTick } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useToyBoxStore } from "@/store/useToyBoxStore";

type Phase = "idle" | "counting" | "launched";

/** Nova's countdown: five, four, three… then she goes. */
export function Countdown({ className }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState<number | null>(null);

  const { contextSafe } = useGSAP({ scope: rootRef });

  const launch = contextSafe(() => {
    if (phase === "counting") return;
    const sound = () => useToyBoxStore.getState().soundEnabled;
    setPhase("counting");
    const tl = gsap.timeline();
    gsap.set("[data-rkt]", { y: 0, x: 0, rotate: 0 });
    gsap.set("[data-rkt-flame]", { scaleY: 0, transformOrigin: "50% 0%" });
    gsap.set("[data-streak]", { opacity: 0, y: 0 });
    [5, 4, 3, 2, 1].forEach((n, i) => {
      tl.call(
        () => {
          setCount(n);
          playTick(sound(), n === 1);
        },
        undefined,
        i * 0.8
      );
      tl.fromTo("[data-count]", { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(2)" }, i * 0.8);
      // the rocket trembles more as zero approaches
      tl.to("[data-rkt]", { x: (i % 2 ? -1 : 1) * (1 + i * 0.7), duration: 0.06, repeat: 9, yoyo: true }, i * 0.8);
    });
    tl.call(() => {
      setCount(0);
      playLaunch(sound());
      setPhase("launched");
    }, undefined, 4.0)
      .to("[data-rkt-flame]", { scaleY: 1, duration: 0.3 }, 4.0)
      .to("[data-rkt]", { y: -620, x: 0, duration: 1.5, ease: "power3.in" }, 4.1)
      .fromTo("[data-streak]", { opacity: 0.9, y: -20 }, { opacity: 0, y: 340, duration: 0.9, stagger: 0.05, ease: "power1.in" }, 4.2)
      .to("[data-rkt]", { y: 0, duration: 0.01, delay: 1.1 })
      .call(() => {
        setPhase("idle");
        setCount(null);
      })
      .set("[data-rkt-flame]", { scaleY: 0 });
  });

  return (
    <div ref={rootRef} className={cn("flex h-full flex-col items-center justify-between gap-4", className)}>
      <div className="relative my-auto h-[19rem] w-full max-w-[26rem] overflow-hidden rounded-[2rem] bg-ink-deep/40">
        <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden="true">
          {[40, 120, 200, 280, 340, 90, 250, 160].map((x, i) => (
            <line key={i} data-streak x1={x} x2={x} y1={30 + (i % 3) * 30} y2={80 + (i % 3) * 30} stroke="#fbf7ee" strokeWidth="3" strokeLinecap="round" opacity="0" />
          ))}
          <ellipse cx="200" cy="278" rx="120" ry="14" fill="rgba(0,0,0,0.25)" />
          <g transform="translate(200 188)">
            <g data-rkt>
              <g data-rkt-flame style={{ transformOrigin: "50% 0%" }}>
                <path d="M-12 74C-8 98 0 112 0 130 0 112 8 98 12 74Z" fill="#f2a65a" />
                <path d="M-6 74C-4 90 0 98 0 108 0 98 4 90 6 74Z" fill="#f7d37a" />
              </g>
              <path d="M-24 -26C-24 -74 -7 -100 0 -114 7 -100 24 -74 24 -26Z" fill="#e6c493" />
              <path d="M-6 -100C-3 -107 0 -114 0 -114S3 -107 6 -100Z" fill="#c8553d" />
              <rect x="-24" y="-26" width="48" height="25" fill="#1b2742" />
              <rect x="-24" y="-1" width="48" height="24" fill="#dfa63c" />
              <rect x="-24" y="23" width="48" height="27" fill="#e6c493" />
              <circle cx="0" cy="36" r="7.5" fill="none" stroke="#c8553d" strokeWidth="3" />
              <rect x="-27" y="50" width="54" height="25" rx="4" fill="#c8553d" />
              <path d="M-24 47L-44 80-24 73Z" fill="#e6c493" />
              <path d="M24 47L44 80 24 73Z" fill="#e6c493" />
            </g>
          </g>
        </svg>
        <div
          aria-live="assertive"
          className="pointer-events-none absolute inset-0 grid place-items-center"
        >
          {count !== null && (
            <span
              data-count
              className="font-display text-[7rem] font-extrabold leading-none text-bone drop-shadow-[0_4px_0_rgba(0,0,0,0.3)]"
            >
              {count === 0 ? "Go!" : count}
            </span>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={launch}
        disabled={phase === "counting"}
        className="rounded-full bg-mustard px-7 py-3.5 font-display text-lg font-extrabold text-ink shadow-[0_6px_0_0_#b07d1c] transition-transform hover:translate-y-0.5 disabled:opacity-60"
      >
        {phase === "counting" ? "T-minus…" : "Start the countdown"}
      </button>
    </div>
  );
}
