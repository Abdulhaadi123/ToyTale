/*
 * Tally's lips. While she talks her mouth is in one of four shapes: closed (a small smile), open ("ah"), wide ("ee")
 * and round ("oo"). A browser voice gives us no sound to look at, so the shapes come from the words themselves: every
 * syllable gets the shape its vowel makes, m, b and p press the lips together, w rounds them, and commas and full stops
 * are rests. The shapes start playing when the sound starts, are kept in step by the word marks the browser sends while
 * it reads (not every browser sends them, so the pace of the voice is also learned from how long each line really took)
 * and the lips close the moment the sound stops.
 *
 * TallyAvatar listens with `onMouth` and writes the shape on the picture (`data-mouth`); the CSS in globals.css does the
 * rest. voice.ts is the only caller of `lipsSay`, `lipsWord` and `lipsStop`, because it is the one that hears the voice
 * start, move on and stop. If the voice is ever replaced by a service that returns real sound, drive `setMouth` from the
 * loudness of that sound instead and leave everything else as it is.
 *
 * Nothing here touches the page, so the timeline can be tested in plain Node (scripts/assistant/lips.test.mjs).
 */

export type Mouth = "m" | "a" | "e" | "o";

/** A mouth shape and when it starts, in milliseconds from the first sound (at the pace of an average voice). */
export interface MouthFrame {
  at: number;
  mouth: Mouth;
}

export interface MouthTimeline {
  /** in order of time; the same shape never follows itself and none is shown for less than SHORTEST_MS */
  frames: MouthFrame[];
  /** where each word starts in the text, and when she says it */
  words: { at: number; time: number }[];
  /** how long the whole line takes */
  ms: number;
}

/* How long things take for an average voice (Tally speaks a little faster than normal). */
const SYLLABLE_MS = 205;
/** lips pressed for m, b and p, rounded for w, teeth for f and v: a quick move in front of the vowel */
const LEAD_MS = 60;
/** the quick change of shape between two syllables that make the same one ("banana"), so the mouth keeps moving */
const DIP_MS = 60;
const COMMA_MS = 190;
const STOP_MS = 340;
/** a shape that would show for less than this is left out, so the mouth never flickers */
const SHORTEST_MS = 45;

/** words, numbers (4,200 is one number), the rests at commas and full stops; everything else is not spoken */
const TOKEN = /[A-Za-z][A-Za-z'’]*|\d[\d,.]*\d|\d|[.!?…]+|[,;:—–]/g;

/** what the mouth does for a moment between two syllables with the same shape */
const DIP: Record<Mouth, Mouth> = { a: "e", o: "e", e: "m", m: "e" };

/** the shape the mouth makes for each spoken digit (zero, one, two ...) */
const DIGIT_SHAPE: Mouth[] = ["o", "o", "o", "e", "o", "a", "e", "e", "a", "a"];

interface Segment {
  mouth: Mouth;
  ms: number;
}

interface Syllable {
  onset: string;
  nucleus: string;
  coda: string;
}

function syllablesOf(word: string): Syllable[] {
  let w = word.toLowerCase().replace(/['’]/g, "");
  // a silent final e ("shape", "make") is not a syllable of its own, but the one in "table" is
  if ((w.match(/[aeiouy]+/g)?.length ?? 0) > 1 && /[^aeiouy]e$/.test(w) && !/[^aeiouy]le$/.test(w)) w = w.slice(0, -1);
  const parts = w.match(/[^aeiouy]*[aeiouy]+/g);
  if (!parts) return [{ onset: w, nucleus: "", coda: "" }];
  // what is left after the last vowel belongs to the last syllable
  parts[parts.length - 1] += w.slice(parts.join("").length);
  return parts.map((part) => {
    const [, onset = "", nucleus = "", coda = ""] = /^([^aeiouy]*)([aeiouy]+)(.*)$/.exec(part) ?? [];
    return { onset, nucleus, coda };
  });
}

/** the shape the vowel of a syllable makes */
function vowelShape(s: Syllable): Mouth {
  const n = s.nucleus;
  if (/ee|ea|ie|ei/.test(n)) return "e";
  // "on", "not", "cup" are open; "go", "toy", "you" are round
  if (/[ou]/.test(n)) return (n === "o" || n === "u") && s.coda ? "a" : "o";
  return n.includes("a") ? "a" : "e";
}

function addSyllable(segments: Segment[], add: (mouth: Mouth, ms: number) => void, s: Syllable, last: boolean, word: string) {
  if (!s.nucleus) {
    add("m", SYLLABLE_MS * 0.6);
    return;
  }
  // the word "I" is said "eye": wide open
  const vowel: Mouth = /^i(['’]|$)/i.test(word) ? "a" : vowelShape(s);
  const lead: Mouth | null = /[mbp]/.test(s.onset) ? "m" : /w|qu/.test(s.onset) ? (vowel === "o" ? null : "o") : /[fv]/.test(s.onset) ? (vowel === "e" ? null : "e") : null;
  // the lips close at the end of a word that ends in m, b or p
  const tail = last && /[mbp]$/.test(s.coda);
  let ms = SYLLABLE_MS - (tail ? LEAD_MS : 0);
  if (lead) {
    add(lead, LEAD_MS);
    ms -= LEAD_MS;
  } else if (segments[segments.length - 1]?.mouth === vowel) {
    add(DIP[vowel], DIP_MS);
    ms -= DIP_MS;
  }
  add(vowel, ms);
  if (tail) add("m", LEAD_MS);
}

/** Numbers are said as words ("two thousand"), which is more syllables than digits. */
function numberShapes(token: string): Mouth[] {
  const digits = token.replace(/\D/g, "");
  const count = 1 + Math.ceil((digits.length - 1) * 1.2);
  const shapes: Mouth[] = [];
  for (let k = 0; k < count; k++) {
    const digit = k < digits.length ? Number(digits[k]) : 0;
    // zeros and the "hundred" and "thousand" after them alternate between wide and open
    shapes.push(digit ? DIGIT_SHAPE[digit] : k % 2 ? "a" : "e");
  }
  return shapes;
}

/** The mouth shapes for one line of speech, and when each word of it starts. */
export function mouthTimeline(text: string): MouthTimeline {
  const segments: Segment[] = [];
  const words: MouthTimeline["words"] = [];
  let time = 0;
  const add = (mouth: Mouth, ms: number) => {
    segments.push({ mouth, ms });
    time += ms;
  };

  for (const match of text.matchAll(TOKEN)) {
    const token = match[0];
    const at = match.index ?? 0;
    if (/^\d/.test(token)) {
      words.push({ at, time });
      for (const shape of numberShapes(token)) add(shape, SYLLABLE_MS);
    } else if (/^[A-Za-z]/.test(token)) {
      words.push({ at, time });
      const syllables = syllablesOf(token);
      syllables.forEach((s, i) => addSyllable(segments, add, s, i === syllables.length - 1, token));
    } else {
      add("m", /[.!?…]/.test(token) ? STOP_MS : COMMA_MS);
    }
  }

  // one frame per change of shape ...
  const changes: MouthFrame[] = [];
  let at = 0;
  for (const segment of segments) {
    if (!changes.length || changes[changes.length - 1].mouth !== segment.mouth) changes.push({ at, mouth: segment.mouth });
    at += segment.ms;
  }
  // ... without the ones too short to see
  const frames: MouthFrame[] = [];
  changes.forEach((frame, i) => {
    const end = changes[i + 1]?.at ?? time;
    if (frames.length && (end - frame.at < SHORTEST_MS || frames[frames.length - 1].mouth === frame.mouth)) return;
    frames.push(frame);
  });
  if (!frames.length) frames.push({ at: 0, mouth: "m" });
  return { frames, words, ms: time };
}

/* ------------------------------------------------------------------ playing the shapes */

type Listener = (mouth: Mouth) => void;

const listeners = new Set<Listener>();
let shown: Mouth = "m";

/** Shows a mouth shape on every picture that is listening. */
export function setMouth(mouth: Mouth): void {
  if (mouth === shown) return;
  shown = mouth;
  listeners.forEach((listener) => listener(mouth));
}

/** Calls `listener` with the shape now and with every change after it; returns the way to stop listening. */
export function onMouth(listener: Listener): () => void {
  listeners.add(listener);
  listener(shown);
  return () => {
    listeners.delete(listener);
  };
}

let line: MouthTimeline | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
/** when the sound started (milliseconds on the page's clock) */
let began = 0;
/** the moment on the same clock that the start of the line falls on; word marks move it */
let origin = 0;
/** how much slower (more than 1) or faster (less than 1) this voice is than the estimate, learned line by line */
let pace = 1;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

function stopTimer() {
  if (timer !== undefined) clearTimeout(timer);
  timer = undefined;
}

function tick() {
  timer = undefined;
  if (!line) return;
  const { frames, ms } = line;
  if (ms <= 0) return;
  let t = (performance.now() - origin) / pace;
  // the voice is slower than the estimate: carry on through the same shapes rather than freeze
  if (ms > 0 && t >= ms) t %= ms;
  let i = frames.length - 1;
  while (i > 0 && frames[i].at > t) i--;
  setMouth(frames[i].mouth);
  const next = i + 1 < frames.length ? frames[i + 1].at : ms;
  timer = setTimeout(tick, Math.max(24, (next - t) * pace));
}

/** The sound has started: move the lips along with these words. */
export function lipsSay(text: string): void {
  stopTimer();
  line = mouthTimeline(text);
  began = origin = performance.now();
  tick();
}

/** The voice says the word that starts at this position in the text: put the lips on it. */
export function lipsWord(charIndex: number): void {
  if (!line) return;
  let word = -1;
  for (let i = 0; i < line.words.length && line.words[i].at <= charIndex; i++) word = i;
  if (word < 0) return;
  origin = performance.now() - line.words[word].time * pace;
  stopTimer();
  tick();
}

/** The sound has stopped: close the lips. `finished` is true when the line was read to the end (not cut short). */
export function lipsStop(finished = false): void {
  stopTimer();
  if (line && finished && line.ms > 0) {
    // how long the line took compared with the estimate; the next lines are paced by it
    const ratio = (performance.now() - began) / line.ms;
    if (ratio > 0.5 && ratio < 2) pace = clamp(pace * 0.5 + ratio * 0.5, 0.7, 1.6);
  }
  line = null;
  setMouth("m");
}
