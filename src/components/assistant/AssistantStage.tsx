"use client";

import type { CSSProperties, ReactNode } from "react";
import { ShoppingBag, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { MicIcon } from "./MicIcon";
import { TallyAvatar, type TallyMood, type TallyState } from "./TallyAvatar";

type Toy = { kind: "block" | "ball" | "ring" | "star"; x: string; y: string; s: string; r0: string; r1: string; dx: string; dy: string; t: string; d: string; letter?: string; c1?: string; c2?: string };

/* Toys floating behind her, in the shop's colours. They sit in the margins so the face is never covered. */
const TOYS: Toy[] = [
  { kind: "block", letter: "A", x: "5%", y: "17%", s: "3rem", r0: "-16deg", r1: "-4deg", dx: "4px", dy: "-12px", t: "8s", d: "0s" },
  { kind: "ball", x: "83%", y: "17%", s: "2.3rem", r0: "0deg", r1: "20deg", dx: "-4px", dy: "-10px", t: "7s", d: "-2s" },
  { kind: "ring", x: "85%", y: "56%", s: "2.9rem", r0: "-8deg", r1: "16deg", dx: "-6px", dy: "-12px", t: "9s", d: "-4s" },
  { kind: "block", letter: "B", x: "3.5%", y: "55%", s: "2.5rem", r0: "12deg", r1: "2deg", dx: "6px", dy: "-9px", t: "10s", d: "-3s", c1: "#a7c9b3", c2: "#6c927c" },
  { kind: "star", x: "70%", y: "36%", s: "1.35rem", r0: "-12deg", r1: "18deg", dx: "-3px", dy: "-8px", t: "6s", d: "-1s" },
  { kind: "star", x: "20%", y: "40%", s: "1rem", r0: "10deg", r1: "-16deg", dx: "3px", dy: "-7px", t: "7.5s", d: "-5s" },
];

const STATUS: Record<TallyState, { line: string; short: string }> = {
  idle: { line: "Tap the mic and ask for a toy", short: "Ready" },
  listening: { line: "Tally is listening", short: "Listening" },
  thinking: { line: "Tally is looking for toys", short: "Looking" },
  speaking: { line: "Tally is speaking", short: "Speaking" },
};

function Tool({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="relative grid h-8 w-8 place-items-center rounded-full bg-white/85 min-[400px]:h-9 min-[400px]:w-9 text-ink shadow-paper backdrop-blur transition-[transform,background-color,opacity] duration-300 ease-spring hover:scale-105 hover:bg-white active:scale-95 disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/**
 * The top of the panel: Tally in a sunny toy room with a status line under her. It is tall while the shopper has not
 * said anything yet and folds into a slim header (her face, her name, the buttons) once the chat starts.
 */
export function AssistantStage({
  state,
  mood,
  compact,
  muted,
  speakable,
  canClear,
  cartCount,
  onToggleMute,
  onClear,
  onCart,
  onClose,
  onHush,
}: {
  state: TallyState;
  mood: TallyMood;
  compact: boolean;
  muted: boolean;
  speakable: boolean;
  canClear: boolean;
  cartCount: number;
  onToggleMute: () => void;
  onClear: () => void;
  onCart: () => void;
  onClose: () => void;
  onHush: () => void;
}) {
  const status = STATUS[state];
  const pillTone =
    state === "listening" ? "bg-mustard text-ink" : state === "speaking" ? "bg-sage-deep text-bone" : "bg-ink text-bone";

  return (
    <div className="tally-stage" data-compact={compact} data-state={state}>
      <div className="tally-toys" aria-hidden="true">
        {TOYS.map((toy, i) => (
          <i
            key={i}
            className={cn("tally-toy", `tally-toy-${toy.kind}`)}
            data-l={toy.letter}
            style={
              {
                ["--x"]: toy.x,
                ["--y"]: toy.y,
                ["--s"]: toy.s,
                ["--r0"]: toy.r0,
                ["--r1"]: toy.r1,
                ["--dx"]: toy.dx,
                ["--dy"]: toy.dy,
                ["--t"]: toy.t,
                ["--d"]: toy.d,
                ...(toy.c1 ? { ["--c1"]: toy.c1, ["--c2"]: toy.c2 } : null),
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="tally-rings" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="tally-stage-avatar">
        <TallyAvatar state={state} mood={mood} />
      </div>

      <div className="tally-stage-name" aria-hidden={compact}>
        <span className="inline-flex items-center gap-2 rounded-full bg-white/85 py-1.5 pl-2.5 pr-3.5 font-display text-sm font-extrabold text-ink shadow-paper backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-sage-deep" aria-hidden="true" />
          Tally
          <span className="hidden font-medium text-ink-soft min-[400px]:inline">toy guide</span>
        </span>
      </div>

      <div className="tally-stage-title" aria-hidden={!compact}>
        <p className="font-display text-[1.15rem] font-extrabold leading-none tracking-tight text-ink">Tally</p>
        <div className="mt-1.5 flex items-center gap-1.5 text-[0.8rem] font-bold leading-none text-ink/75" role={compact ? "status" : undefined}>
          {compact && state === "speaking" ? (
            <button
              type="button"
              onClick={onHush}
              aria-label="Stop Tally talking"
              className="pointer-events-auto -my-1 -ml-1 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink/10 transition-colors hover:bg-ink/20"
            >
              <span className="h-2 w-2 rounded-[2px] bg-current" aria-hidden="true" />
            </button>
          ) : (
            <span
              className={cn("h-2 w-2 rounded-full", state === "idle" ? "bg-sage-deep" : state === "listening" ? "bg-clay" : "bg-ink")}
              aria-hidden="true"
            />
          )}
          {status.short}
        </div>
      </div>

      <div className="tally-stage-tools">
        {speakable && (
          <Tool label={muted ? "Let Tally talk" : "Stop Tally talking"} onClick={onToggleMute}>
            {muted ? <VolumeX className="h-[1.1rem] w-[1.1rem]" /> : <Volume2 className="h-[1.1rem] w-[1.1rem]" />}
          </Tool>
        )}
        <Tool label="Start a new chat" onClick={onClear} disabled={!canClear}>
          <Trash2 className="h-[1.05rem] w-[1.05rem]" />
        </Tool>
        <Tool label={cartCount > 0 ? `Open your cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : "Open your cart"} onClick={onCart}>
          <ShoppingBag className="h-[1.1rem] w-[1.1rem]" />
          {cartCount > 0 && (
            <span className="absolute -right-1 -top-1 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-clay px-1 font-display text-[0.65rem] font-extrabold text-bone ring-2 ring-white">
              {cartCount}
            </span>
          )}
        </Tool>
        <Tool label="Close Tally" onClick={onClose}>
          <X className="h-[1.15rem] w-[1.15rem]" />
        </Tool>
      </div>

      <div className="tally-stage-pill" aria-hidden={compact}>
        <div
          className={cn(
            "inline-flex max-w-[calc(100vw-2.5rem)] items-center gap-2.5 rounded-full py-2.5 pl-4 pr-4 font-display text-[0.88rem] font-bold shadow-lift transition-colors duration-300",
            pillTone,
            state === "speaking" && "pr-2.5"
          )}
          role={compact ? undefined : "status"}
        >
          {state === "idle" ? (
            <MicIcon className="h-4 w-4 shrink-0 text-mustard" />
          ) : state === "thinking" ? (
            <span className="tally-dots shrink-0" aria-hidden="true">
              <i style={{ ["--i" as string]: 0 }} />
              <i style={{ ["--i" as string]: 1 }} />
              <i style={{ ["--i" as string]: 2 }} />
            </span>
          ) : (
            <span className="tally-bars shrink-0" aria-hidden="true">
              {[0.5, 0.9, 0.65, 1, 0.55].map((h, i) => (
                <i key={i} style={{ ["--i" as string]: i, ["--h" as string]: `${h * 100}%` }} />
              ))}
            </span>
          )}
          <span className="truncate">{status.line}</span>
          {state === "speaking" && !compact && (
            <button
              type="button"
              onClick={onHush}
              aria-label="Stop Tally talking"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-bone/20 transition-colors hover:bg-bone/35"
            >
              <span className="h-2.5 w-2.5 rounded-[3px] bg-current" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
