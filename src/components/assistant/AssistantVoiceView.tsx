"use client";

import { useState, type Ref } from "react";
import { X } from "lucide-react";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { STARTER_PROMPTS } from "@/lib/assistant/brain";
import { AssistantDeck } from "./AssistantDeck";
import { AssistantDock } from "./AssistantDock";
import { AssistantScene } from "./AssistantScene";
import { AssistantStatus } from "./AssistantStatus";
import { AssistantTools } from "./AssistantTools";
import { MicIcon } from "./MicIcon";
import type { AssistantController } from "./useAssistantController";

const WELCOME = "Hi, I'm Tally. Tell me who the toy is for and what you'd like to spend.";

/**
 * The voice view. Tally is the whole screen: she sits in a toy room at the top with a speech balloon, and the toys she
 * found are a row of cards under her. She says her answer, then goes through the toys one by one; the row slides along
 * with her and her balloon always shows what she is saying about the toy in front. There are no chat bubbles: the
 * shopper's own words are one line under her, and the only controls are the big microphone, a way back to typing and
 * the sound button.
 */
export function AssistantVoiceView({
  c,
  muted,
  cartCount,
  micRef,
  onToggleMute,
  onType,
  onCart,
  onClose,
  onNavigate,
}: {
  c: AssistantController;
  muted: boolean;
  cartCount: number;
  micRef: Ref<HTMLButtonElement>;
  onToggleMute: () => void;
  onType: () => void;
  onCart: () => void;
  onClose: () => void;
  onNavigate: () => void;
}) {
  const reduced = useReducedMotion();
  const { answer, question, state, stops, items, step } = c;

  // An answer that was already there when this view opened (the panel was closed and opened again, or the shopper came
  // back from typing) is shown as it is. Only an answer that arrives while the view is open is typed out and flies in.
  const [openedWith] = useState(() => answer?.id);
  const instant = reduced || answer?.id === openedWith;

  const stop = stops[step];
  const looking = state === "thinking";
  const listening = state === "listening";
  const hasToys = items.length > 0;
  const hasChat = !!question || !!answer;
  // with toys the next things to say sit under them; without toys they are the list that fills the screen
  const next = answer?.suggestions?.length ? answer.suggestions : STARTER_PROMPTS;

  return (
    <>
      <div className="shrink-0 p-2.5 pb-0 sm:p-3 sm:pb-0">
        <AssistantScene
          state={state}
          mood={c.mood}
          line={stop?.line ?? WELCOME}
          lineKey={`${answer?.id ?? "welcome"}:${step}`}
          typeLine={!instant}
          heard={c.interim}
          tools={<AssistantTools className="tally-scene-tools" canClear={hasChat} cartCount={cartCount} onClear={c.reset} onCart={onCart} onClose={onClose} />}
        />
      </div>

      <div className="tally-main">
        {question && (
          <div className="tally-ask" data-quiet={listening ? "" : undefined}>
            <p className="tally-ask-q">
              {question.via === "voice" && <MicIcon className="h-3.5 w-3.5 shrink-0 text-clay" />}
              <span className="sr-only">You asked: </span>
              <span className="truncate">&ldquo;{question.text}&rdquo;</span>
            </p>
            {!looking && !!answer?.understood?.length && (
              <ul className="tally-ask-tags" aria-label="What I understood">
                {answer.understood.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {hasToys || looking ? (
          <AssistantDeck key={answer?.id ?? "none"} items={items} pickId={answer?.pickId} step={step} loading={looking} instant={instant} onStep={c.goTo} onNavigate={onNavigate} />
        ) : (
          <div className="tally-ideas" data-lenis-prevent>
            <p className="tally-ideas-title">Try saying</p>
            <ul>
              {next.map((prompt) => (
                <li key={prompt}>
                  <button type="button" onClick={() => c.send(prompt, "text")} className="tally-idea">
                    <MicIcon className="h-4 w-4 shrink-0 text-clay" />
                    <span>&ldquo;{prompt}&rdquo;</span>
                  </button>
                </li>
              ))}
            </ul>
            {!hasChat && (
              <p className="tally-privacy">Your voice goes to your browser&rsquo;s own speech service, not to ToyTale. The chat is kept in this tab only.</p>
            )}
          </div>
        )}

        <AssistantStatus state={state} suggestions={hasToys ? (answer?.suggestions ?? []) : []} onSuggest={(text) => c.send(text, "text")} onHush={c.hush} />
      </div>

      {/* what a screen reader needs while the screen shows pictures only */}
      <p className="sr-only" role="status">
        {listening ? "Listening" : looking ? "Looking for toys" : ""}
      </p>

      {c.notice && (
        <div role="alert" className="mx-3 mb-2 flex items-start gap-2 rounded-2xl bg-clay/12 py-2.5 pl-3.5 pr-2 text-sm leading-snug text-clay-deep">
          <p className="min-w-0 flex-1 pt-0.5">{c.notice}</p>
          <button type="button" onClick={c.dismissNotice} aria-label="Dismiss" className="grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors hover:bg-clay/15">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <AssistantDock state={state} micRef={micRef} muted={muted} soundable={c.speakable} onMic={c.toggleMic} onType={onType} onToggleMute={onToggleMute} />
    </>
  );
}
