"use client";

import { useEffect, useRef, type Ref } from "react";
import { X } from "lucide-react";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { STARTER_PROMPTS } from "@/lib/assistant/brain";
import { useAssistantStore } from "@/store/useAssistantStore";
import { AssistantComposer } from "./AssistantComposer";
import { AssistantMessages } from "./AssistantMessages";
import { AssistantStage } from "./AssistantStage";
import type { AssistantController } from "./useAssistantController";

/**
 * The chat view: the stage on top (tall for the welcome, a slim header once the chat starts), the conversation as
 * messages with the toys she found under each answer, and a bar with a text box and a microphone at the bottom. She
 * only writes here. A tap on the microphone hands over to the voice view.
 */
export function AssistantChatView({
  c,
  cartCount,
  micRef,
  inputRef,
  onVoice,
  onCart,
  onClose,
  onNavigate,
}: {
  c: AssistantController;
  cartCount: number;
  micRef: Ref<HTMLButtonElement>;
  inputRef: Ref<HTMLInputElement>;
  onVoice: () => void;
  onCart: () => void;
  onClose: () => void;
  onNavigate: () => void;
}) {
  const messages = useAssistantStore((s) => s.messages);
  const typed = useAssistantStore((s) => s.typed);
  const markTyped = useAssistantStore((s) => s.markTyped);
  const reduced = useReducedMotion();

  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const anchored = useRef(false);
  const chatting = useRef(false);
  const firstScroll = useRef(true);

  const compact = messages.length > 0 || c.state !== "idle";
  useEffect(() => {
    chatting.current = compact;
  }, [compact]);

  // keep the newest line in view, unless the shopper scrolled up to read something or an answer is being shown from its start
  useEffect(() => {
    const el = scroller.current;
    const inner = content.current;
    if (!el || !inner) return;
    const onScroll = () => {
      pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    const watcher = new ResizeObserver(() => {
      if (chatting.current && pinned.current && !anchored.current) el.scrollTop = el.scrollHeight;
    });
    watcher.observe(inner);
    return () => {
      el.removeEventListener("scroll", onScroll);
      watcher.disconnect();
    };
  }, [reduced]);

  // A new line. The shopper's own words go to the bottom. Her answer is shown from where the question starts, with the
  // toys she found right under it: the whole of the one she recommends if it fits, rather than the end of the list.
  useEffect(() => {
    const el = scroller.current;
    const inner = content.current;
    if (!el || !inner) return;
    const last = messages[messages.length - 1];
    const picks = last?.role === "tally" ? inner.querySelectorAll<HTMLElement>("[data-pick]") : null;
    const pick = picks && picks.length > 0 ? picks[picks.length - 1] : null;
    const smooth = !firstScroll.current && !reduced;
    firstScroll.current = false;
    if (!pick) {
      anchored.current = false;
      pinned.current = true;
      el.scrollTop = last ? el.scrollHeight : 0;
      return;
    }
    anchored.current = true;
    const origin = el.getBoundingClientRect().top - el.scrollTop;
    const turn = inner.querySelector<HTMLElement>("[data-turn]") ?? pick;
    const turnTop = turn.getBoundingClientRect().top - origin;
    const box = pick.getBoundingClientRect();
    const top = Math.min(Math.max(box.bottom - origin + 14 - el.clientHeight, turnTop - 10), box.top - origin - 12);
    el.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "auto" });
  }, [messages, reduced]);

  return (
    <>
      <div className="shrink-0 p-2.5 pb-0 sm:p-3 sm:pb-0">
        <AssistantStage
          state={c.state}
          mood={c.mood}
          compact={compact}
          canClear={messages.length > 0}
          cartCount={cartCount}
          onClear={c.reset}
          onCart={onCart}
          onClose={onClose}
          onHush={c.hush}
        />
      </div>

      <div ref={scroller} data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-3 pt-3.5">
        <div ref={content}>
          {messages.length === 0 && c.state === "idle" ? (
            <div className="px-1 pb-1 text-center">
              <h2 className="font-display text-[1.5rem] font-extrabold leading-none tracking-tight">Hi, I&rsquo;m Tally.</h2>
              <p className="story-voice mx-auto mt-2 max-w-[21rem] text-[1.2rem] leading-snug text-ink-soft">
                Tell me who the toy is for and what you&rsquo;d like to spend.
              </p>
              <ul className="mt-4 flex flex-wrap justify-center gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <li key={prompt}>
                    <button
                      type="button"
                      onClick={() => c.send(prompt, "text")}
                      className="h-9 rounded-full bg-white px-3.5 font-display text-[0.82rem] font-bold text-ink shadow-paper ring-1 ring-ink/10 transition-[transform,background-color] duration-300 ease-spring hover:scale-[1.03] hover:bg-bone active:scale-95"
                    >
                      {prompt}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mx-auto mt-4 max-w-[21rem] text-xs leading-relaxed text-ink-soft">
                Your voice goes to your browser&rsquo;s own speech service, not to ToyTale. The chat is kept in this tab only.
              </p>
            </div>
          ) : (
            <AssistantMessages
              messages={messages}
              typed={typed}
              state={c.state}
              interim={c.interim}
              onTyped={markTyped}
              onSuggest={(text) => c.send(text, "text")}
              onNavigate={onNavigate}
            />
          )}
        </div>
      </div>

      {c.notice && (
        <div role="alert" className="mx-3 mb-2 flex items-start gap-2 rounded-2xl bg-clay/12 py-2.5 pl-3.5 pr-2 text-sm leading-snug text-clay-deep">
          <p className="min-w-0 flex-1 pt-0.5">{c.notice}</p>
          <button type="button" onClick={c.dismissNotice} aria-label="Dismiss" className="grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors hover:bg-clay/15">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <AssistantComposer listening={c.state === "listening"} interim={c.interim} micRef={micRef} inputRef={inputRef} onSend={(text) => c.send(text, "text")} onMic={onVoice} />
    </>
  );
}
