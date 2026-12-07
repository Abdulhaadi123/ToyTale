"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { assistantBrain } from "@/lib/assistant";
import type { BrainReply } from "@/lib/assistant/brain";
import { canListen, canSpeak, speak, startListening, stopSpeaking, type ListenError, type Listener } from "@/lib/assistant/voice";
import { useLiveCatalog } from "@/lib/commerce/live";
import { useVisibleCategories } from "@/lib/commerce/useCategories";
import { useAssistantStore } from "@/store/useAssistantStore";
import type { TallyMood, TallyState } from "./TallyAvatar";

/** What the panel tells the shopper when the microphone does not work, in plain words. */
const NOTICE: Record<Exclude<ListenError, "aborted">, string> = {
  denied: "The microphone is blocked. Allow it in your browser's address bar, or type instead.",
  "no-mic": "I can't find a microphone on this device. You can type instead.",
  "no-speech": "I didn't hear anything. Tap the mic and try again.",
  network: "The browser's speech service can't be reached right now. You can type instead.",
  unsupported: "This browser can't listen. Voice works in Chrome, Edge and Safari. You can always type.",
  other: "Voice didn't work this time. Try again, or type instead.",
};

/** Even a quick answer takes a moment to look up when you ask a person, so she is shown thinking for at least this long. */
const THINK_MS = 750;

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export interface AssistantController {
  /** what she is doing right now */
  state: TallyState;
  /** how she looks while resting: from the mood of her last answer */
  mood: TallyMood;
  /** the words heard so far while the shopper is talking */
  interim: string;
  /** a short explanation when voice did not work */
  notice: string | null;
  dismissNotice: () => void;
  /** this browser can listen / can talk (false until the page is ready) */
  listenable: boolean;
  speakable: boolean;
  /** send a message; `via` decides whether she answers aloud */
  send: (text: string, via?: "voice" | "text") => void;
  /** start listening, or finish the sentence when already listening */
  toggleMic: () => void;
  /** stop her talking */
  hush: () => void;
  /** stop listening and talking right now (the panel was closed); an answer already being worked out still arrives, silently */
  halt: () => void;
  /** halt, drop any answer on its way and forget the conversation */
  reset: () => void;
}

/**
 * Everything the panel does besides drawing: the microphone, the brain and her voice, in one place. The three can
 * overlap (the shopper talks over her, asks again while she thinks), so each has a token: when a new one starts the
 * old ones are numbered out and anything they report afterwards is ignored.
 */
export function useAssistantController(): AssistantController {
  const products = useLiveCatalog();
  const categories = useVisibleCategories();
  const mood = useAssistantStore((s): TallyMood => {
    for (let i = s.messages.length - 1; i >= 0; i--) {
      const m = s.messages[i];
      if (m.role === "tally") return m.mood ?? "happy";
    }
    return "happy";
  });

  const [state, setState] = useState<TallyState>("idle");
  const [interim, setInterim] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [caps, setCaps] = useState({ listen: false, speak: false });

  const listener = useRef<Listener | null>(null);
  const micToken = useRef(0);
  const requestToken = useRef(0);
  const speechToken = useRef(0);
  /** the shopper is talking with her: after she answers aloud, the microphone opens again by itself */
  const handsFree = useRef(false);
  const live = useRef({ products, categories });
  /** set when the panel was closed: answers that arrive after that are shown but not read aloud */
  const silent = useRef(false);

  useEffect(() => {
    live.current = { products, categories };
  }, [products, categories]);

  useEffect(() => {
    setCaps({ listen: canListen(), speak: canSpeak() });
    // browsers fill the list of voices lazily; asking early means the first answer already has a good one
    if (canSpeak()) window.speechSynthesis.getVoices();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 7000);
    return () => window.clearTimeout(t);
  }, [notice]);

  const halt = useCallback(() => {
    silent.current = true;
    micToken.current++;
    speechToken.current++;
    handsFree.current = false;
    listener.current?.abort();
    listener.current = null;
    stopSpeaking();
    setState((s) => (s === "thinking" ? s : "idle"));
    setInterim("");
  }, []);

  useEffect(() => halt, [halt]);

  const startMic = useCallback(
    (auto: boolean, send: (text: string, via: "voice" | "text") => void) => {
      if (listener.current) return;
      silent.current = false;
      stopSpeaking();
      speechToken.current++;
      requestToken.current++;
      const mine = ++micToken.current;
      let heard = false;
      setNotice(null);
      setInterim("");
      const started = startListening({
        onStart: () => {
          if (mine === micToken.current) setState("listening");
        },
        onInterim: (text) => {
          if (mine === micToken.current) setInterim(text);
        },
        onFinal: (text) => {
          if (mine !== micToken.current) return;
          heard = true;
          send(text, "voice");
        },
        onError: (kind) => {
          if (mine !== micToken.current) return;
          handsFree.current = false;
          // when she opened the microphone again by herself, silence is just the end of the conversation
          if (kind === "aborted" || (kind === "no-speech" && auto)) return;
          setNotice(NOTICE[kind]);
        },
        onEnd: () => {
          if (mine !== micToken.current) return;
          listener.current = null;
          setInterim("");
          if (!heard) setState((s) => (s === "listening" ? "idle" : s));
        },
      });
      listener.current = started;
      if (started) handsFree.current = true;
    },
    []
  );

  const send: (raw: string, via?: "voice" | "text") => Promise<void> = useCallback(
    async (raw, via = "text") => {
      const text = raw.trim();
      if (!text) return;
      silent.current = false;
      listener.current?.abort();
      listener.current = null;
      micToken.current++;
      speechToken.current++;
      stopSpeaking();
      if (via === "text") handsFree.current = false;
      const token = ++requestToken.current;
      setNotice(null);
      setInterim("");

      const store = useAssistantStore.getState();
      store.addMessage({ role: "you", text, via });
      setState("thinking");

      let reply: BrainReply;
      try {
        const [answer] = await Promise.all([
          Promise.resolve(assistantBrain({ text, session: useAssistantStore.getState().session, products: live.current.products, categories: live.current.categories })),
          wait(THINK_MS),
        ]);
        reply = answer;
      } catch {
        reply = {
          text: "Something went wrong on my side. Please try that again.",
          speech: "Something went wrong on my side. Please try that again.",
          productIds: [],
          hasMore: false,
          understood: [],
          suggestions: [],
          mood: "oops",
          session: useAssistantStore.getState().session,
        };
      }
      // a newer question, a stop or a closed panel replaced this one while it was being worked out
      if (token !== requestToken.current) return;

      const now = useAssistantStore.getState();
      now.setSession(reply.session);
      now.addMessage({
        role: "tally",
        text: reply.text,
        productIds: reply.productIds,
        pickId: reply.pickId,
        understood: reply.understood,
        suggestions: reply.suggestions,
        hasMore: reply.hasMore,
        mood: reply.mood,
      });

      if (via === "voice" && !now.muted && canSpeak() && !silent.current) {
        const mine = ++speechToken.current;
        setState("speaking");
        const finish = () => {
          if (mine !== speechToken.current) return;
          speechToken.current++;
          setState("idle");
          if (handsFree.current) startMic(true, (t, v) => void send(t, v));
        };
        speak(reply.speech, { onEnd: finish });
        // some browsers never report the end of a sentence (a tab in the background, a voice that failed to load)
        window.setTimeout(finish, Math.min(40000, 2500 + reply.speech.length * 110));
      } else {
        setState("idle");
      }
    },
    [startMic]
  );

  const toggleMic = useCallback(() => {
    if (!canListen()) {
      setNotice(NOTICE.unsupported);
      return;
    }
    if (listener.current) {
      // tapping again means "that's all": what was heard so far is sent
      handsFree.current = false;
      listener.current.stop();
      return;
    }
    startMic(false, (t, v) => void send(t, v));
  }, [send, startMic]);

  const hush = useCallback(() => {
    speechToken.current++;
    handsFree.current = false;
    stopSpeaking();
    setState((s) => (s === "speaking" ? "idle" : s));
  }, []);

  const reset = useCallback(() => {
    halt();
    requestToken.current++;
    setState("idle");
    useAssistantStore.getState().clear();
    setNotice(null);
  }, [halt]);

  return {
    state,
    mood,
    interim,
    notice,
    dismissNotice: () => setNotice(null),
    listenable: caps.listen,
    speakable: caps.speak,
    send: (text, via = "text") => void send(text, via),
    toggleMic,
    hush,
    halt,
    reset,
  };
}
