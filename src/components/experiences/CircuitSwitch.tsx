"use client";

import { useState } from "react";
import { playSwitchClick } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useToyBoxStore } from "@/store/useToyBoxStore";

/**
 * Volt's loop: battery, switch, bulb and fan in one circle. Open the loop
 * anywhere (flip the switch, or lift the fan out) and everything stops.
 */
export function CircuitSwitch({ className }: { className?: string }) {
  const [switchOn, setSwitchOn] = useState(false);
  const [fanIn, setFanIn] = useState(true);
  const closed = switchOn && fanIn;

  const sound = () => useToyBoxStore.getState().soundEnabled;
  const flip = () => {
    playSwitchClick(sound());
    setSwitchOn((v) => !v);
  };
  const toggleFan = () => {
    playSwitchClick(sound());
    setFanIn((v) => !v);
  };

  const wire = "M70 70H350V230H70Z";

  return (
    <div className={cn("flex h-full flex-col items-center justify-between gap-4", className)}>
      <svg viewBox="0 0 420 300" className="my-auto w-full max-w-[26rem] select-none" role="img" aria-label={closed ? "A closed circuit: the bulb is lit and the fan is spinning" : "An open circuit: the bulb is dark and the fan is still"}>
        {/* wire */}
        <path d={wire} fill="none" stroke="#1b2742" strokeOpacity="0.55" strokeWidth="9" strokeLinejoin="round" />
        {closed && (
          <path
            d={wire}
            fill="none"
            stroke="#ffd36b"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="2 26"
            style={{ animation: "electrons 0.7s linear infinite" }}
          />
        )}

        {/* battery (left) */}
        <g transform="translate(70 150)">
          <rect x="-30" y="-46" width="60" height="92" rx="12" fill="#c8553d" />
          <circle cx="-11" cy="-22" r="7" fill="#c9a24a" />
          <circle cx="11" cy="-22" r="7" fill="#c9a24a" />
          <text x="0" y="28" textAnchor="middle" fontSize="10" fontWeight="800" letterSpacing="0.5" fill="#fbf7ee" fontFamily="var(--font-display)">
            CELL
          </text>
        </g>

        {/* switch (top) */}
        <g transform="translate(210 70)">
          <rect x="-52" y="-20" width="104" height="40" rx="20" fill="#8aab94" />
          <circle cx="-30" cy="0" r="6" fill="#fbf7ee" />
          <circle cx="30" cy="0" r="6" fill="#fbf7ee" />
          <g style={{ transform: switchOn ? "rotate(0deg)" : "rotate(-34deg)", transformOrigin: "-30px 0px", transition: "transform 0.25s var(--ease-spring)" }}>
            <rect x="-30" y="-5" width="60" height="10" rx="5" fill="#fbf7ee" />
          </g>
        </g>

        {/* bulb (right) */}
        <g transform="translate(350 150)">
          {closed && <circle r="62" fill="#ffd36b" opacity="0.35" style={{ animation: "twinkle 1.6s ease-in-out infinite" }} />}
          <rect x="-22" y="14" width="44" height="30" rx="8" fill="#f1c1b0" />
          <circle cy="-8" r="30" fill={closed ? "#ffd36b" : "#efe3cb"} stroke="#1b2742" strokeOpacity="0.2" strokeWidth="2" style={{ transition: "fill 0.3s" }} />
          <path d="M-9 -2L0 10 9 -2" fill="none" stroke={closed ? "#c8553d" : "#9a8d78"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* fan (bottom) */}
        <g transform="translate(210 230)">
          {fanIn ? (
            <>
              <rect x="-34" y="4" width="68" height="26" rx="10" fill="#8aab94" />
              <g style={{ animation: closed ? "spin-fan 0.35s linear infinite" : undefined, transformOrigin: "0px -8px" }}>
                <ellipse cx="-22" cy="-8" rx="22" ry="8" fill="#dfa63c" />
                <ellipse cx="22" cy="-8" rx="22" ry="8" fill="#5a8cb3" />
                <circle cy="-8" r="6" fill="#e3a53b" stroke="#fbf7ee" strokeWidth="2" />
              </g>
            </>
          ) : (
            <>
              <rect x="-34" y="-3" width="68" height="6" rx="3" fill="#0000" stroke="#c8553d" strokeWidth="3" strokeDasharray="6 8" />
              <text y="-18" textAnchor="middle" fontSize="12" fontWeight="800" fill="#c8553d" fontFamily="var(--font-display)">
                GAP IN THE LOOP
              </text>
            </>
          )}
        </g>
      </svg>

      <div className="flex flex-col items-center gap-3">
        <p className="story-voice text-center text-[1.5rem] leading-tight" aria-live="polite">
          {closed ? "The loop is closed. Everything runs." : fanIn ? "Open loop. Nothing flows." : "No fan, no loop. Nothing flows."}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={flip}
            aria-pressed={switchOn}
            className="rounded-full bg-ink px-5 py-2.5 font-display font-bold text-bone shadow-[0_5px_0_0_var(--color-ink-deep)] transition-transform hover:translate-y-0.5"
          >
            {switchOn ? "Open the switch" : "Flip the switch"}
          </button>
          <button
            type="button"
            onClick={toggleFan}
            aria-pressed={!fanIn}
            className="rounded-full bg-bone px-5 py-2.5 font-display font-bold text-ink ring-2 ring-ink/20 transition-colors hover:bg-ink hover:text-bone"
          >
            {fanIn ? "Lift the fan out" : "Put the fan back"}
          </button>
        </div>
      </div>
    </div>
  );
}
