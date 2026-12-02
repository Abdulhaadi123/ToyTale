"use client";

import { useEffect, useRef, useState } from "react";
import { Dices } from "lucide-react";
import { playDiceRoll } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useToyBoxStore } from "@/store/useToyBoxStore";

const DICE = [
  {
    label: "Who",
    bg: "bg-clay text-bone",
    faces: ["Bow", "Cubby", "Nova", "Sol", "Volt", "Rollo", "Pip", "A very small dragon"],
  },
  {
    label: "Where",
    bg: "bg-mustard text-ink",
    faces: [
      "on the moon",
      "under the sofa",
      "inside a cloud",
      "at the bottom of the garden",
      "on a train to nowhere",
      "in a house made of blocks",
      "behind the rainbow",
      "in the middle of the night",
    ],
  },
  {
    label: "What happens",
    bg: "bg-sage text-ink",
    faces: [
      "loses a wheel",
      "finds a map",
      "has to cross a river",
      "learns a secret",
      "meets a new friend",
      "builds a bridge",
      "tells a very long joke",
      "forgets what day it is",
    ],
  },
] as const;

const pick = (n: number) => Math.floor(Math.random() * n);

/** Roll three dice, get the first line of a story. The child writes the rest. */
export function StoryDice({ className }: { className?: string }) {
  const [faces, setFaces] = useState<number[]>([0, 0, 0]);
  const [rolling, setRolling] = useState<boolean[]>([false, false, false]);
  const [rolled, setRolled] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const ts = timers.current;
    return () => ts.forEach((t) => window.clearInterval(t));
  }, []);

  const roll = (which: number[]) => {
    playDiceRoll(useToyBoxStore.getState().soundEnabled);
    setRolled(true);
    setRolling((r) => r.map((v, i) => (which.includes(i) ? true : v)));
    which.forEach((d, k) => {
      let ticks = 0;
      const total = 9 + k * 3;
      const id = window.setInterval(() => {
        ticks += 1;
        setFaces((f) => f.map((v, i) => (i === d ? pick(DICE[d].faces.length) : v)));
        if (ticks >= total) {
          window.clearInterval(id);
          setRolling((r) => r.map((v, i) => (i === d ? false : v)));
        }
      }, 70);
      timers.current.push(id);
    });
  };

  const busy = rolling.some(Boolean);
  const sentence = rolled
    ? `${DICE[0].faces[faces[0]]}, ${DICE[1].faces[faces[1]]}, ${DICE[2].faces[faces[2]]}.`
    : null;

  return (
    <div className={cn("flex h-full flex-col items-center justify-between gap-5", className)}>
      <div className="grid w-full max-w-[30rem] grid-cols-3 gap-3">
        {DICE.map((d, i) => (
          <button
            key={d.label}
            type="button"
            onClick={() => roll([i])}
            disabled={busy}
            aria-label={`Re-roll the ${d.label} die. Currently: ${rolled ? d.faces[faces[i]] : "not rolled yet"}`}
            className={cn(
              "flex aspect-square flex-col items-center justify-center gap-1 rounded-3xl p-3 text-center shadow-[0_6px_0_0_rgba(17,26,48,0.25)] transition-transform hover:-translate-y-0.5",
              d.bg,
              rolling[i] && "animate-[wobble_0.18s_linear_infinite]"
            )}
          >
            <span className="eyebrow opacity-80">{d.label}</span>
            <span className="font-display text-[0.95rem] font-extrabold leading-tight sm:text-lg">
              {rolled ? d.faces[faces[i]] : "?"}
            </span>
          </button>
        ))}
      </div>

      <p className="story-voice min-h-[5.5rem] max-w-md text-center text-[1.9rem] leading-tight" aria-live="polite">
        {sentence ? (
          <>
            {sentence}
            <span className="mt-2 block text-[1.2rem] text-ink-soft">…and then what?</span>
          </>
        ) : (
          "Roll to get the first line of a story."
        )}
      </p>

      <button
        type="button"
        onClick={() => roll([0, 1, 2])}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 font-display font-bold text-bone shadow-[0_5px_0_0_var(--color-ink-deep)] transition-transform hover:translate-y-0.5 disabled:opacity-60"
      >
        <Dices className="h-5 w-5" />
        {rolled ? "Roll again" : "Roll the dice"}
      </button>
    </div>
  );
}
