"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useCartCount } from "@/lib/commerce/live";
import { trapFocus } from "@/lib/focus";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { useAssistantStore } from "@/store/useAssistantStore";
import { useCartStore } from "@/store/useCartStore";
import { AssistantChatView } from "./AssistantChatView";
import { AssistantVoiceView } from "./AssistantVoiceView";
import { useAssistantController } from "./useAssistantController";

/** How long the panel stays in the page after it was closed, so it can slide away. */
const EXIT_MS = 450;

function PanelBody({ open }: { open: boolean }) {
  const mode = useAssistantStore((s) => s.mode);
  const setMode = useAssistantStore((s) => s.setMode);
  const muted = useAssistantStore((s) => s.muted);
  const setMuted = useAssistantStore((s) => s.setMuted);
  const setOpen = useAssistantStore((s) => s.setOpen);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const cartCount = useCartCount();
  const phone = useMediaQuery("(max-width: 639px)");
  const voice = mode === "voice";
  // on a computer the voice view is a big stage in the middle of the screen, with the page dimmed behind it
  const stage = voice && !phone;
  // she answers aloud (and walks through the toys) in the voice view and only writes in the chat view
  const c = useAssistantController(voice);

  const root = useRef<HTMLDivElement>(null);
  const mic = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [shown, setShown] = useState(false);

  // slide in on the frame after it is added to the page, slide out when closed
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(open));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // closing stops the microphone and her voice at once
  const { halt } = c;
  useEffect(() => {
    if (!open) halt();
  }, [open, halt]);

  // the microphone button is where a first-time visitor should land
  useEffect(() => {
    if (open) mic.current?.focus({ preventScroll: true });
  }, [open]);

  // on a phone the panel is the whole screen and on a computer the voice stage covers the page, so the page behind must not scroll
  useEffect(() => {
    if (!open || !(phone || stage)) return;
    lockScroll();
    return () => unlockScroll();
  }, [open, phone, stage]);

  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => document.getElementById("tally-launcher")?.focus({ preventScroll: true }));
  }, [setOpen]);

  // A tap on the microphone in the chat view: she takes over the whole panel and starts listening. A browser that
  // cannot listen stays in the chat view, with the reason shown.
  const goVoice = () => {
    if (!c.listenable) {
      c.toggleMic();
      return;
    }
    setMode("voice");
    c.toggleMic();
    requestAnimationFrame(() => mic.current?.focus({ preventScroll: true }));
  };

  // "Type instead": whatever she was saying or hearing stops, and the cursor is waiting in the text box.
  const goChat = () => {
    c.halt();
    // she already said and showed the answers, so the chat view does not type them out again
    useAssistantStore.getState().markAllTyped();
    setMode("chat");
    requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  };

  const onNavigate = () => {
    if (phone) close();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
    } else if (e.key === "Tab" && (phone || stage) && root.current) {
      trapFocus(e.nativeEvent, root.current);
    }
  };

  return (
    <>
      {/* The page behind the voice stage, dimmed (it is only there on a computer, see .tally-backdrop). It stays in the page
          while the stage is not shown so it can fade out. A click on it does nothing (it must not stop her in the middle of
          an answer), but it keeps the focus where it was so Escape still closes. */}
      <div className="tally-backdrop" data-open={stage && shown && open} aria-hidden="true" onMouseDown={(e) => e.preventDefault()} />
      <div
        ref={root}
        role="dialog"
        aria-modal={phone || stage ? true : undefined}
        aria-label="Tally, your toy guide"
        data-open={shown && open}
        data-mode={mode}
        onKeyDown={onKeyDown}
        className="tally-panel fixed inset-x-0 top-0 z-[90] flex h-dvh flex-col overflow-hidden bg-paper sm:inset-x-auto sm:bottom-[6.5rem] sm:right-6 sm:top-auto sm:h-[min(48rem,calc(100dvh-7.25rem))] sm:w-[27rem] sm:rounded-[2rem] sm:shadow-lift sm:ring-1 sm:ring-ink/10"
      >
        {voice ? (
          <AssistantVoiceView
            c={c}
            muted={muted}
            cartCount={cartCount}
            micRef={mic}
            onToggleMute={() => {
              if (!muted) c.hush();
              setMuted(!muted);
            }}
            onType={goChat}
            onCart={() => setDrawerOpen(true)}
            onClose={close}
            onNavigate={onNavigate}
          />
        ) : (
          <AssistantChatView c={c} cartCount={cartCount} micRef={mic} inputRef={input} onVoice={goVoice} onCart={() => setDrawerOpen(true)} onClose={close} onNavigate={onNavigate} />
        )}
      </div>
    </>
  );
}

/**
 * Tally's panel: a card at the bottom right on a computer and the whole screen on a phone. It is loaded the first time
 * someone opens it (see AssistantLauncher) and stays in the page for a moment after closing so it can slide away.
 * It has two views of the same conversation: the chat (typing, messages) and the voice view (she talks and shows the
 * toys one by one).
 */
export function AssistantPanel() {
  const open = useAssistantStore((s) => s.open);
  const [render, setRender] = useState(open);

  useEffect(() => {
    if (open) {
      setRender(true);
      return;
    }
    const timer = window.setTimeout(() => setRender(false), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!render) return null;
  return <PanelBody open={open} />;
}
