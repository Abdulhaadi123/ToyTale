/*
 * Voice for the assistant: the shopper talks (speech to text) and Tally talks back (text to speech).
 *
 * Both halves are the browser's own: nothing is installed and nothing is stored by ToyTale. Chrome, Edge and Safari
 * can listen; Firefox cannot, so every caller must be ready for `canListen()` to be false and fall back to typing.
 * The browser's speech service (not ToyTale) turns the sound into words, which is why the panel says so in plain
 * words. These are the only two functions the rest of the assistant uses, so a different speech service (for
 * example a streaming one) can replace this file without touching the screen.
 */

export type ListenError = "denied" | "no-mic" | "no-speech" | "network" | "unsupported" | "aborted" | "other";

export interface ListenHandlers {
  /** the microphone is open */
  onStart?: () => void;
  /** the words heard so far, updating while the shopper is still talking */
  onInterim: (text: string) => void;
  /** the finished sentence, once */
  onFinal: (text: string) => void;
  onError: (error: ListenError) => void;
  /** always the last call, whether the sentence finished, nothing was heard or listening was stopped */
  onEnd: () => void;
}

export interface Listener {
  /** stop listening and still deliver what was heard */
  stop: () => void;
  /** stop listening and throw away what was heard */
  abort: () => void;
}

/* The parts of the browser's speech recognition that are used here (declared locally so no extra typings are needed). */
interface RecognitionAlternative {
  transcript: string;
}
interface RecognitionResult {
  isFinal: boolean;
  [index: number]: RecognitionAlternative | undefined;
}
interface RecognitionEvent {
  results: { length: number; [index: number]: RecognitionResult | undefined };
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** This browser can turn speech into text. */
export const canListen = (): boolean => recognitionConstructor() !== null;

/** This browser can read text aloud. */
export const canSpeak = (): boolean => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

/** English that matches the browser's language when it is English ("en-PK", "en-GB"), else US English. */
export function voiceLanguage(): string {
  if (typeof navigator === "undefined") return "en-US";
  const lang = navigator.language || "en-US";
  return /^en(-|$)/i.test(lang) ? (lang.length > 2 ? lang : "en-US") : "en-US";
}

function errorKind(code: string): ListenError {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "denied";
    case "audio-capture":
      return "no-mic";
    case "no-speech":
      return "no-speech";
    case "network":
      return "network";
    case "aborted":
      return "aborted";
    default:
      return "other";
  }
}

/**
 * Opens the microphone for one sentence. Returns null when the browser cannot listen (the error is reported through
 * the handlers, so callers have a single path for every failure).
 */
export function startListening(handlers: ListenHandlers, lang: string = voiceLanguage()): Listener | null {
  const Ctor = recognitionConstructor();
  if (!Ctor) {
    handlers.onError("unsupported");
    handlers.onEnd();
    return null;
  }
  const rec = new Ctor();
  rec.lang = lang;
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 1;

  let finalText = "";
  let latest = "";
  let failed = false;
  let aborted = false;
  let ended = false;

  rec.onstart = () => handlers.onStart?.();
  rec.onresult = (event) => {
    let done = "";
    let interim = "";
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      const piece = result?.[0]?.transcript ?? "";
      if (result?.isFinal) done += piece;
      else interim += piece;
    }
    finalText = done.trim();
    latest = `${done}${interim}`.trim();
    if (latest) handlers.onInterim(latest);
  };
  rec.onerror = (event) => {
    const kind = errorKind(event.error);
    if (kind === "aborted" && aborted) return;
    failed = true;
    handlers.onError(kind);
  };
  rec.onend = () => {
    if (ended) return;
    ended = true;
    const heard = aborted ? "" : finalText || latest;
    if (!failed && !aborted) {
      if (heard) handlers.onFinal(heard);
      else handlers.onError("no-speech");
    }
    handlers.onEnd();
  };

  try {
    rec.start();
  } catch {
    ended = true;
    handlers.onError("other");
    handlers.onEnd();
    return null;
  }
  return {
    stop: () => {
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
    },
    abort: () => {
      aborted = true;
      try {
        rec.abort();
      } catch {
        /* already stopped */
      }
    },
  };
}

/* ------------------------------------------------------------------ speaking */

export interface SpeakHandlers {
  /** Tally has started talking */
  onStart?: () => void;
  /** Tally has finished, or was stopped, or could not talk at all */
  onEnd: () => void;
}

/** Kept so the browser does not throw the sentence away before it finishes (a known quirk of some browsers). */
let current: SpeechSynthesisUtterance | null = null;

function pickVoice(lang: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
  if (!voices.length) return null;
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang.toLowerCase() === lang.toLowerCase() ? 4 : 0) +
    (/natural|neural|online/i.test(v.name) ? 3 : 0) +
    (/google/i.test(v.name) ? 2 : 0) +
    (/female|samantha|aria|jenny|zira|karen|moira|tessa|serena|libby|sonia/i.test(v.name) ? 1 : 0) +
    (v.default ? 0.5 : 0);
  return [...voices].sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** Reads one short message aloud, replacing anything that was being said. */
export function speak(text: string, handlers: SpeakHandlers, lang: string = voiceLanguage()): void {
  if (!canSpeak() || !text.trim()) {
    handlers.onEnd();
    return;
  }
  const synth = window.speechSynthesis;
  // only clear the queue when something is in it: cancelling an idle engine right before speaking makes some
  // browsers drop the new sentence, and Tally speaks several short sentences in a row
  if (synth.speaking || synth.pending) synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 1.03;
  utterance.pitch = 1.1;
  const voice = pickVoice(lang);
  if (voice) utterance.voice = voice;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    if (current === utterance) current = null;
    handlers.onEnd();
  };
  utterance.onstart = () => handlers.onStart?.();
  utterance.onend = finish;
  utterance.onerror = finish;
  current = utterance;
  synth.speak(utterance);
}

/** Stops Tally mid-sentence. The unfinished message reports through its own `onEnd`. */
export function stopSpeaking(): void {
  if (canSpeak()) window.speechSynthesis.cancel();
}
