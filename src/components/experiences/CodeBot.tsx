"use client";

import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { ArrowUp, RotateCcw, RotateCw, Play, Trash2 } from "lucide-react";
import { playSuccess, playWoodTapSound } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useToyBoxStore } from "@/store/useToyBoxStore";

type Cmd = "F" | "L" | "R";
interface Level {
  name: string;
  hint: string;
  start: { x: number; y: number; d: number };
  goal: { x: number; y: number };
  walls: { x: number; y: number }[];
}

// directions: 0 up, 1 right, 2 down, 3 left
const DIRS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

const LEVELS: Level[] = [
  {
    name: "First steps",
    hint: "Rollo faces up. How many steps to the star?",
    start: { x: 0, y: 4, d: 0 },
    goal: { x: 0, y: 1 },
    walls: [],
  },
  {
    name: "Turn the corner",
    hint: "Go up, then turn. Rollo only knows left and right of where it's facing.",
    start: { x: 0, y: 4, d: 0 },
    goal: { x: 3, y: 2 },
    walls: [{ x: 1, y: 3 }],
  },
  {
    name: "Around the wall",
    hint: "The wooden wall is in the way. Plan the whole path first.",
    start: { x: 0, y: 4, d: 0 },
    goal: { x: 4, y: 0 },
    walls: [
      { x: 2, y: 2 },
      { x: 2, y: 3 },
      { x: 2, y: 4 },
      { x: 3, y: 1 },
    ],
  },
];

const MAX = 14;
const GLYPH: Record<Cmd, { label: string; icon: React.ReactNode }> = {
  F: { label: "Forward", icon: <ArrowUp className="h-5 w-5" strokeWidth={3} /> },
  L: { label: "Turn left", icon: <RotateCcw className="h-5 w-5" strokeWidth={3} /> },
  R: { label: "Turn right", icon: <RotateCw className="h-5 w-5" strokeWidth={3} /> },
};

function RolloIcon() {
  return (
    <svg viewBox="0 0 60 60" className="h-full w-full" aria-hidden="true">
      <rect x="6" y="14" width="10" height="16" rx="4" fill="#23232b" />
      <rect x="44" y="14" width="10" height="16" rx="4" fill="#23232b" />
      <rect x="6" y="36" width="10" height="16" rx="4" fill="#23232b" />
      <rect x="44" y="36" width="10" height="16" rx="4" fill="#23232b" />
      <rect x="11" y="8" width="38" height="46" rx="14" fill="#e6c493" />
      <rect x="11" y="34" width="38" height="20" rx="10" fill="#8aab94" />
      <rect x="16" y="14" width="28" height="14" rx="7" fill="#141b30" />
      <circle cx="24" cy="21" r="3.2" fill="#ffd36b" />
      <circle cx="36" cy="21" r="3.2" fill="#ffd36b" />
    </svg>
  );
}

/** A tiny "teach the robot" puzzle. Plan a path, press Go, debug if Rollo bonks. */
export function CodeBot({ className }: { className?: string }) {
  const [levelIndex, setLevelIndex] = useState(0);
  const level = LEVELS[levelIndex];
  const [program, setProgram] = useState<Cmd[]>([]);
  const [pos, setPos] = useState(level.start);
  const [running, setRunning] = useState(false);
  const [bump, setBump] = useState(0);
  const [status, setStatus] = useState<"idle" | "won" | "bonk" | "short">("idle");
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const sound = () => useToyBoxStore.getState().soundEnabled;

  const reset = (lvl = level) => {
    if (timer.current) window.clearTimeout(timer.current);
    setPos(lvl.start);
    setRunning(false);
    setStatus("idle");
    setStepIndex(null);
  };

  const add = (c: Cmd) => {
    if (running || program.length >= MAX) return;
    playWoodTapSound(sound());
    if (status !== "idle") reset();
    setProgram((p) => [...p, c]);
  };

  const run = () => {
    if (running || program.length === 0) return;
    reset();
    setRunning(true);
    let cur = { ...level.start };
    let i = 0;

    const step = () => {
      if (i >= program.length) {
        setRunning(false);
        setStepIndex(null);
        setStatus(cur.x === level.goal.x && cur.y === level.goal.y ? "won" : "short");
        if (cur.x === level.goal.x && cur.y === level.goal.y) win();
        return;
      }
      const cmd = program[i];
      setStepIndex(i);
      if (cmd === "L") cur = { ...cur, d: (cur.d + 3) % 4 };
      else if (cmd === "R") cur = { ...cur, d: (cur.d + 1) % 4 };
      else {
        const [dx, dy] = DIRS[cur.d];
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const blocked =
          nx < 0 || ny < 0 || nx > 4 || ny > 4 || level.walls.some((w) => w.x === nx && w.y === ny);
        if (blocked) {
          setBump((b) => b + 1);
          setRunning(false);
          setStatus("bonk");
          return;
        }
        cur = { ...cur, x: nx, y: ny };
      }
      setPos(cur);
      playWoodTapSound(sound());
      if (cur.x === level.goal.x && cur.y === level.goal.y) {
        setRunning(false);
        setStatus("won");
        setStepIndex(null);
        win();
        return;
      }
      i += 1;
      timer.current = window.setTimeout(step, 520);
    };
    timer.current = window.setTimeout(step, 250);
  };

  const win = () => {
    playSuccess(sound());
    confetti({
      particleCount: 70,
      spread: 70,
      origin: { y: 0.65 },
      colors: ["#c8553d", "#e3a53b", "#8aab94", "#5a8cb3"],
      disableForReducedMotion: true,
      zIndex: 130,
    });
  };

  const nextLevel = () => {
    const next = (levelIndex + 1) % LEVELS.length;
    setLevelIndex(next);
    setProgram([]);
    reset(LEVELS[next]);
  };

  return (
    <div className={cn("flex h-full flex-col items-center gap-3", className)}>
      <p className="story-voice text-center text-[1.35rem] leading-tight">
        Level {levelIndex + 1}: {level.name}
      </p>

      <div
        className="relative aspect-square w-full max-w-[18.5rem] overflow-hidden rounded-3xl bg-paper p-1.5 shadow-paper"
        role="img"
        aria-label={`A five by five grid. ${level.hint}`}
      >
        <div className="relative h-full w-full">
          {Array.from({ length: 25 }).map((_, i) => (
            <span
              key={i}
              className="absolute rounded-xl bg-paper-deep/70"
              style={{ left: `${(i % 5) * 20 + 0.6}%`, top: `${Math.floor(i / 5) * 20 + 0.6}%`, width: "18.8%", height: "18.8%" }}
            />
          ))}
          {level.walls.map((w) => (
            <span
              key={`${w.x}-${w.y}`}
              className="absolute rounded-xl bg-beech shadow-[inset_0_-4px_0_rgba(27,39,66,0.15)]"
              style={{ left: `${w.x * 20 + 0.6}%`, top: `${w.y * 20 + 0.6}%`, width: "18.8%", height: "18.8%" }}
            />
          ))}
          <svg
            viewBox="0 0 24 24"
            className="absolute text-mustard"
            style={{ left: `${level.goal.x * 20 + 3}%`, top: `${level.goal.y * 20 + 3}%`, width: "14%", height: "14%", animation: "wobble 2.4s ease-in-out infinite" }}
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="m12 2 2.9 6.6 7.1.7-5.4 4.8 1.6 7L12 17.4 5.8 21l1.6-7L2 9.3l7.1-.7z" />
          </svg>
          <div
            className="absolute transition-[left,top] duration-[420ms] ease-out-expo"
            style={{ left: `${pos.x * 20 + 1}%`, top: `${pos.y * 20 + 1}%`, width: "18%", height: "18%" }}
          >
            <div
              key={bump}
              className="h-full w-full transition-transform duration-[400ms] ease-spring"
              style={{ transform: `rotate(${pos.d * 90}deg)`, animation: bump ? "bot-bump 0.4s" : undefined }}
            >
              <RolloIcon />
            </div>
          </div>
        </div>
      </div>

      <div className="min-h-[2.6rem] w-full max-w-[18.5rem]">
        <ol
          className="flex min-h-[2.6rem] flex-wrap gap-1.5 rounded-2xl bg-bone/70 p-1.5"
          aria-label="Rollo's program"
        >
          {program.length === 0 && (
            <li className="px-2 py-1.5 text-sm text-ink-soft">Add steps below, then press Go.</li>
          )}
          {program.map((c, i) => (
            <li
              key={i}
              className={cn(
                "grid h-9 w-9 place-items-center rounded-xl font-bold transition-all",
                stepIndex === i ? "scale-110 bg-clay text-bone" : "bg-ink text-bone"
              )}
              title={GLYPH[c].label}
            >
              {GLYPH[c].icon}
            </li>
          ))}
        </ol>
      </div>

      <div className="flex items-center gap-2">
        {(Object.keys(GLYPH) as Cmd[]).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => add(c)}
            aria-label={`Add: ${GLYPH[c].label}`}
            className="grid h-12 w-12 place-items-center rounded-2xl bg-bone shadow-[0_4px_0_0_#d8c9a6] transition-transform hover:translate-y-0.5 active:translate-y-1"
          >
            {GLYPH[c].icon}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setProgram([]);
            reset();
          }}
          aria-label="Clear program"
          className="grid h-12 w-12 place-items-center rounded-2xl text-ink/70 ring-2 ring-ink/15 transition-colors hover:bg-ink hover:text-bone"
        >
          <Trash2 className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={run}
          disabled={running || program.length === 0}
          className="flex h-12 items-center gap-2 rounded-2xl bg-clay px-5 font-display font-extrabold text-bone shadow-[0_4px_0_0_var(--color-clay-deep)] transition-transform hover:translate-y-0.5 disabled:opacity-50"
        >
          <Play className="h-4 w-4" fill="currentColor" /> Go
        </button>
      </div>

      <p className="story-voice min-h-[2.4rem] text-center text-[1.25rem] leading-tight" aria-live="polite">
        {status === "won" && "Instructions received. Probably. (And Rollo got the star!)"}
        {status === "bonk" && "Bonk! Rollo did exactly what you said. Find the bug."}
        {status === "short" && "Rollo ran out of steps. Is the star where you thought?"}
        {status === "idle" && level.hint}
      </p>
      {status === "won" && (
        <button
          type="button"
          onClick={nextLevel}
          className="rounded-full bg-ink px-5 py-2 font-display text-sm font-bold text-bone"
        >
          {levelIndex === LEVELS.length - 1 ? "Play again from level 1" : "Next level"}
        </button>
      )}
    </div>
  );
}
