"use client";

import type { Ref } from "react";
import { Keyboard, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/cn";
import { MicIcon } from "./MicIcon";
import type { TallyState } from "./TallyAvatar";

/** What the big button does next, written under it. */
const CAPTION: Record<TallyState, string> = {
  idle: "Tap to talk",
  listening: "Tap when you're done",
  thinking: "One moment",
  speaking: "Tap to interrupt",
};

/**
 * The bottom of the voice view: a big microphone in the middle (the only thing that needs doing), the way back to
 * typing on its left and the sound button on its right.
 */
export function AssistantDock({
  state,
  micRef,
  muted,
  soundable,
  onMic,
  onType,
  onToggleMute,
}: {
  state: TallyState;
  micRef: Ref<HTMLButtonElement>;
  muted: boolean;
  /** this browser can read aloud, so the sound button means something */
  soundable: boolean;
  onMic: () => void;
  onType: () => void;
  onToggleMute: () => void;
}) {
  const listening = state === "listening";

  return (
    <div className="tally-dock">
      <button type="button" onClick={onType} className="tally-dock-side">
        <span className="tally-dock-icon">
          <Keyboard className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="tally-dock-label">Type instead</span>
      </button>

      <div className="tally-dock-mid">
        <button
          ref={micRef}
          type="button"
          onClick={onMic}
          aria-label={listening ? "Stop listening and send" : "Talk to Tally"}
          aria-pressed={listening}
          className={cn(
            "tally-dock-mic relative grid place-items-center rounded-full transition-[transform,box-shadow,background-color] duration-200",
            listening
              ? "bg-mustard text-ink shadow-[0_6px_0_0_#a8741b] active:translate-y-[4px] active:shadow-[0_2px_0_0_#a8741b]"
              : "bg-clay text-bone shadow-[0_6px_0_0_var(--color-clay-deep)] hover:bg-[#c85a43] active:translate-y-[4px] active:shadow-[0_2px_0_0_var(--color-clay-deep)]"
          )}
        >
          {listening && <span className="tally-pulse" aria-hidden="true" />}
          {listening ? <span className="h-5 w-5 rounded-[5px] bg-current" aria-hidden="true" /> : <MicIcon className="h-[1.9rem] w-[1.9rem]" />}
        </button>
        <span className="tally-dock-caption" aria-hidden="true">
          {CAPTION[state]}
        </span>
      </div>

      {soundable ? (
        <button type="button" onClick={onToggleMute} aria-label={muted ? "Let Tally talk" : "Stop Tally talking"} className="tally-dock-side">
          <span className="tally-dock-icon">{muted ? <VolumeX className="h-5 w-5" aria-hidden="true" /> : <Volume2 className="h-5 w-5" aria-hidden="true" />}</span>
          <span className="tally-dock-label" aria-hidden="true">
            {muted ? "Sound off" : "Sound on"}
          </span>
        </button>
      ) : (
        <span aria-hidden="true" />
      )}
    </div>
  );
}
