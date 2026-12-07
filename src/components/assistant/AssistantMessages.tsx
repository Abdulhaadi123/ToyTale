"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ProductSummary } from "@/data/catalog";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { useLiveCatalog } from "@/lib/commerce/live";
import type { AssistantMessage } from "@/store/useAssistantStore";
import { MicIcon } from "./MicIcon";
import { ProductPickCard } from "./ProductPickCard";
import { TallyAvatar, type TallyMood, type TallyState } from "./TallyAvatar";

/** Her words appear as if typed: a letter or a few every 30 ms, never more than 48 steps (about a second and a half). */
const TYPE_MS = 30;
function typingSteps(length: number) {
  const step = Math.max(1, Math.ceil(length / 48));
  return { step, ticks: Math.ceil(length / step) };
}

/**
 * The words not typed yet stay in the line, only invisible, so her bubble has its final size from the first letter and
 * nothing jumps while she types.
 */
function Typed({ text, play, onDone }: { text: string; play: boolean; onDone: () => void }) {
  const [count, setCount] = useState(play ? 0 : text.length);
  const finish = useRef(onDone);
  useEffect(() => {
    finish.current = onDone;
  });
  useEffect(() => {
    if (!play) {
      finish.current();
      return;
    }
    const { step } = typingSteps(text.length);
    let n = 0;
    const timer = window.setInterval(() => {
      n = Math.min(text.length, n + step);
      setCount(n);
      if (n >= text.length) {
        window.clearInterval(timer);
        finish.current();
      }
    }, TYPE_MS);
    return () => window.clearInterval(timer);
  }, [text, play]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, count)}
        {count < text.length && <span className="tally-caret" />}
        <span className="invisible">{text.slice(count)}</span>
      </span>
    </>
  );
}

/** Her small round face next to what she says. */
function Face({ state = "idle", mood = "happy" }: { state?: TallyState; mood?: TallyMood }) {
  return (
    <span className="mb-0.5 block h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[linear-gradient(180deg,#ffffff,#b9d8ec)] shadow-paper ring-2 ring-white">
      <TallyAvatar crop="head" still watch={false} state={state} mood={mood} />
    </span>
  );
}

function YouBubble({ message, turn }: { message: AssistantMessage; turn: boolean }) {
  return (
    <div className="flex justify-end" data-turn={turn ? "" : undefined}>
      <p className="max-w-[85%] rounded-[1.4rem] rounded-br-md bg-ink px-4 py-2.5 text-[0.95rem] leading-snug text-bone shadow-paper">
        {message.via === "voice" && <MicIcon className="mr-1.5 inline h-3.5 w-3.5 -translate-y-px text-mustard" />}
        <span className="sr-only">You said: </span>
        {message.text}
      </p>
    </div>
  );
}

function TallyBlock({
  message,
  byId,
  latest,
  alreadyTyped,
  onTyped,
  onSuggest,
  onNavigate,
}: {
  message: AssistantMessage;
  byId: Map<string, ProductSummary>;
  latest: boolean;
  alreadyTyped: boolean;
  onTyped: (id: string) => void;
  onSuggest: (text: string) => void;
  onNavigate: () => void;
}) {
  const reduced = useReducedMotion();
  const play = !alreadyTyped && !reduced;
  const items = (message.productIds ?? [])
    .map((id) => byId.get(id))
    .filter((p): p is ProductSummary => !!p)
    .sort((a, b) => Number(b.id === message.pickId) - Number(a.id === message.pickId));
  const ids = items.map((p) => p.id);
  const instant = alreadyTyped;
  // Everything under her words is already in the page (so the panel knows how tall the answer is and where to scroll),
  // it just pops in one after another once she has finished typing: `--lead` is how long that takes.
  const lead = play ? typingSteps(message.text.length).ticks * (TYPE_MS / 1000) : 0;

  return (
    <div style={{ ["--lead" as string]: `${lead}s` }}>
      <div className="flex items-end gap-2.5">
        <Face mood={message.mood ?? "happy"} />
        <p className="story-voice inline-block min-w-0 max-w-[calc(100%-3rem)] rounded-[1.4rem] rounded-bl-md bg-bone px-4 py-3 text-[1.15rem] leading-snug shadow-paper ring-1 ring-ink/8">
          <Typed text={message.text} play={play} onDone={() => onTyped(message.id)} />
        </p>
      </div>

      {!!message.understood?.length && (
        <ul className={`mt-2.5 flex flex-wrap gap-1.5 pl-[3rem] ${instant ? "" : "tally-card"}`} style={{ ["--i" as string]: 0 }} aria-label="What I understood">
          {message.understood.map((u) => (
            <li key={u} className="rounded-full bg-sage/30 px-2.5 py-1 text-xs font-bold text-sage-deep">
              {u}
            </li>
          ))}
        </ul>
      )}

      {items.length > 0 && (
        <div className="mt-3 flex flex-col gap-2.5" aria-live="off">
          {items.map((p, i) => (
            <div key={p.id} data-pick={p.id === message.pickId ? "" : undefined}>
              <ProductPickCard product={p} featured={p.id === message.pickId} index={i} instant={instant} list={ids} onNavigate={onNavigate} />
            </div>
          ))}
        </div>
      )}

      {latest && !!message.suggestions?.length && (
        <div className="tally-card mt-3 flex flex-wrap gap-2" style={{ ["--i" as string]: items.length }}>
          {message.suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSuggest(s)}
              className="h-10 rounded-full bg-white/80 px-4 font-display text-sm font-bold text-ink shadow-paper ring-1 ring-ink/10 transition-[transform,background-color] duration-300 ease-spring hover:scale-[1.03] hover:bg-white active:scale-95"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The conversation: what the shopper said (ink bubbles), what Tally answered (her face and a typed-out line), the toys
 * she found one after another under it, and while it is happening a dashed bubble with the words heard so far or three
 * dots for "looking".
 */
export function AssistantMessages({
  messages,
  typed,
  state,
  interim,
  onTyped,
  onSuggest,
  onNavigate,
}: {
  messages: AssistantMessage[];
  typed: Record<string, true>;
  state: TallyState;
  interim: string;
  onTyped: (id: string) => void;
  onSuggest: (text: string) => void;
  onNavigate: () => void;
}) {
  const catalog = useLiveCatalog();
  const byId = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);
  const lastTally = [...messages].reverse().find((m) => m.role === "tally")?.id;
  // where the newest question starts: the panel scrolls here when her answer arrives
  const lastYou = [...messages].reverse().find((m) => m.role === "you")?.id;

  return (
    <div className="flex flex-col gap-3.5" role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation with Tally">
      {messages.map((m) =>
        m.role === "you" ? (
          <YouBubble key={m.id} message={m} turn={m.id === lastYou} />
        ) : (
          <TallyBlock
            key={m.id}
            message={m}
            byId={byId}
            latest={m.id === lastTally && state !== "thinking" && state !== "listening"}
            alreadyTyped={!!typed[m.id]}
            onTyped={onTyped}
            onSuggest={onSuggest}
            onNavigate={onNavigate}
          />
        )
      )}

      {/* what she hears right now (the same words also run in the bottom bar, for when the list above is long) */}
      {state === "listening" && (
        <div className="flex justify-end" aria-hidden="true">
          <p className="max-w-[88%] rounded-[1.4rem] rounded-br-md border-2 border-dashed border-ink/30 bg-white/60 px-4 py-2.5 text-[0.95rem] leading-snug">
            {interim ? interim : <span className="text-ink-soft">Listening…</span>}
            <span className="tally-caret" />
          </p>
        </div>
      )}

      {state === "thinking" && (
        <div className="flex items-end gap-2.5" aria-hidden="true">
          <Face state="thinking" />
          <p className="rounded-[1.4rem] rounded-bl-md bg-bone px-4 py-3.5 text-ink-soft shadow-paper ring-1 ring-ink/8">
            <span className="tally-dots">
              <i style={{ ["--i" as string]: 0 }} />
              <i style={{ ["--i" as string]: 1 }} />
              <i style={{ ["--i" as string]: 2 }} />
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
