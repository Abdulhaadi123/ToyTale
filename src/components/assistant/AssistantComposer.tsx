"use client";

import { useState, type FormEvent, type Ref } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/cn";
import { MicIcon } from "./MicIcon";

/**
 * The bottom bar: a big microphone button (the main way to use Tally), a text box for people who would rather type
 * and a send button that only appears once something is typed. While she is listening the text box turns into a live
 * sound bar and the microphone becomes a stop button. (In the chat view a tap on the microphone hands over to the
 * voice view, so the listening look is only seen for a moment here.)
 */
export function AssistantComposer({
  listening,
  interim,
  micRef,
  inputRef,
  onSend,
  onMic,
}: {
  listening: boolean;
  /** the words heard so far while she listens */
  interim: string;
  micRef: Ref<HTMLButtonElement>;
  inputRef?: Ref<HTMLInputElement>;
  onSend: (text: string) => void;
  onMic: () => void;
}) {
  const [value, setValue] = useState("");
  // the bar is one line, so it shows the latest words
  const heard = interim.length > 44 ? `…${interim.slice(-42).trimStart()}` : interim;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = value.trim();
    if (!text) return;
    onSend(text);
    setValue("");
  };

  return (
    <form onSubmit={submit} className="relative z-[1] flex items-center gap-2.5 border-t border-ink/10 bg-paper px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
      {listening ? (
        <div className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-full bg-ink px-5 text-bone">
          <span className="tally-bars shrink-0 text-mustard" aria-hidden="true">
            {[0.45, 0.8, 0.6, 1, 0.7, 0.9, 0.5].map((h, i) => (
              <i key={i} style={{ ["--i" as string]: i, ["--h" as string]: `${h * 100}%` }} />
            ))}
          </span>
          <span className="sr-only">Listening. Say it now.</span>
          <span className={cn("min-w-0 flex-1 truncate font-display text-sm", heard ? "font-semibold" : "font-bold")} aria-hidden="true">
            {heard || "Listening. Say it now."}
          </span>
        </div>
      ) : (
        <label className="flex h-14 min-w-0 flex-1 items-center rounded-full bg-bone pl-5 pr-1.5 ring-1 ring-ink/12 transition-shadow focus-within:ring-2 focus-within:ring-ink">
          <span className="sr-only">What are you looking for?</span>
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            enterKeyHint="send"
            autoComplete="off"
            maxLength={200}
            placeholder="Or type what you want"
            className="h-full min-w-0 flex-1 bg-transparent text-[0.95rem] outline-none placeholder:text-ink-soft/70"
          />
          <button
            type="submit"
            disabled={!value.trim()}
            aria-label="Send"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-bone transition-[transform,opacity] duration-300 ease-spring hover:scale-105 active:scale-90 disabled:pointer-events-none disabled:scale-50 disabled:opacity-0"
          >
            <ArrowUp className="h-5 w-5" strokeWidth={2.6} />
          </button>
        </label>
      )}

      <button
        ref={micRef}
        type="button"
        onClick={onMic}
        aria-label={listening ? "Stop listening and send" : "Talk to Tally"}
        aria-pressed={listening}
        className={cn(
          "relative grid h-14 w-14 shrink-0 place-items-center rounded-full transition-[transform,box-shadow,background-color] duration-200 active:translate-y-[3px]",
          listening
            ? "bg-mustard text-ink shadow-[0_5px_0_0_#a8741b] active:shadow-[0_2px_0_0_#a8741b]"
            : "bg-clay text-bone shadow-[0_5px_0_0_var(--color-clay-deep)] hover:bg-[#c85a43] active:shadow-[0_2px_0_0_var(--color-clay-deep)]"
        )}
      >
        {listening && <span className="tally-pulse" aria-hidden="true" />}
        {listening ? <span className="h-4 w-4 rounded-[4px] bg-current" aria-hidden="true" /> : <MicIcon className="h-6 w-6" />}
      </button>
    </form>
  );
}
