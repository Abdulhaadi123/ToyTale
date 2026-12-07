// Tests for how her voice moves her lips: the lips start with the sound, follow its word marks and close when it
// stops, is replaced or is cut off. The browser's speech engine is replaced by one the test controls.
//   npm run test:assistant
import assert from "node:assert/strict";
import { test } from "node:test";

/* A speech engine the test drives by hand: it never talks on its own, the test says when each sentence starts, which
   word it is on and when it ends (or fails), the way a browser reports them. */
const spoken = [];
globalThis.window = globalThis;
globalThis.SpeechSynthesisUtterance = class {
  constructor(text) {
    this.text = text;
  }
};
const engine = {
  speaking: false,
  pending: false,
  cancelled: 0,
  getVoices: () => [],
  speak(utterance) {
    spoken.push(utterance);
    this.pending = true;
  },
  cancel() {
    this.cancelled++;
    this.speaking = false;
    this.pending = false;
  },
};
Object.defineProperty(globalThis, "speechSynthesis", { configurable: true, value: engine });

const { speak, stopSpeaking } = await import("@/lib/assistant/voice");
const { onMouth } = await import("@/lib/assistant/lips");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const last = () => spoken[spoken.length - 1];

/** records what the mouth does from now on */
function watch() {
  const seen = [];
  const stop = onMouth((m) => seen.push(m));
  seen.length = 0;
  return { seen, stop };
}

test("the lips stay closed until the sound starts, move with it and close when it ends", async () => {
  stopSpeaking();
  const { seen, stop } = watch();
  let ended = 0;
  speak("Hello there, little one", { onEnd: () => ended++ });
  await sleep(250);
  assert.equal(seen.length, 0, "nothing moves before the browser says the sentence started");

  last().onstart({});
  await sleep(500);
  assert.ok(seen.length >= 3, `the shapes play while the sound plays (${seen.length})`);

  last().onend({});
  assert.equal(seen.at(-1), "m", "closed the moment the sound ends");
  assert.equal(ended, 1);
  const after = seen.length;
  await sleep(300);
  assert.equal(seen.length, after, "nothing moves after the end");
  stop();
});

test("a sentence cut off by an error closes the lips too", async () => {
  stopSpeaking();
  const { seen, stop } = watch();
  let ended = 0;
  speak("Something went wrong on my side", { onEnd: () => ended++ });
  last().onstart({});
  await sleep(200);
  last().onerror({ error: "synthesis-failed" });
  assert.equal(seen.at(-1), "m");
  assert.equal(ended, 1);
  stop();
});

test("stopping her closes the lips at once, and the late end report changes nothing", async () => {
  stopSpeaking();
  const { seen, stop } = watch();
  let ended = 0;
  speak("Here are four wooden toys", { onEnd: () => ended++ });
  const first = last();
  first.onstart({});
  await sleep(200);
  stopSpeaking();
  assert.equal(seen.at(-1), "m", "closed without waiting for the browser's report");
  first.onend({});
  first.onend({});
  assert.equal(ended, 1, "the end is reported once");
  const after = seen.length;
  await sleep(200);
  assert.equal(seen.length, after);
  stop();
});

test("a sentence that replaced another keeps its own lips when the old one reports its end late", async () => {
  stopSpeaking();
  const { seen, stop } = watch();
  let endedOld = 0;
  let endedNew = 0;
  speak("Next the alphabet blocks", { onEnd: () => endedOld++ });
  const old = last();
  old.onstart({});
  engine.speaking = true;
  await sleep(150);

  speak("Then the magnetic rocket", { onEnd: () => endedNew++ });
  const fresh = last();
  assert.ok(fresh !== old);
  assert.equal(seen.at(-1), "m", "the old sentence has no lips any more");
  fresh.onstart({});
  await sleep(150);
  const before = seen.length;

  old.onerror({ error: "interrupted" });
  assert.equal(endedOld, 1);
  assert.equal(endedNew, 0);
  await sleep(500);
  assert.ok(seen.length > before + 2, `the new sentence's lips keep moving after the old one's late report (${seen.length - before})`);

  fresh.onend({});
  assert.equal(seen.at(-1), "m");
  assert.equal(endedNew, 1);
  stop();
});

test("word marks start the lips when the browser never says the sentence started, and keep them in step", async () => {
  stopSpeaking();
  engine.speaking = false;
  const { seen, stop } = watch();
  speak("Here are four wooden toys for a four year old", { onEnd: () => {} });
  const utterance = last();
  utterance.onboundary({ name: "sentence", charIndex: 0 });
  assert.equal(seen.length, 0, "a sentence mark is not a word");
  utterance.onboundary({ name: "word", charIndex: 0 });
  assert.ok(seen.length >= 1, "the first word mark starts the lips");
  await sleep(120);
  utterance.onboundary({ name: "word", charIndex: 14 });
  await sleep(120);
  assert.ok(seen.every((m) => ["m", "a", "e", "o"].includes(m)));
  utterance.onend({});
  assert.equal(seen.at(-1), "m");
  stop();
});

test("a browser that reports neither start nor words still gets moving lips, a moment after the sentence is handed over", async () => {
  stopSpeaking();
  const { seen, stop } = watch();
  speak("Wooden toys for you", { onEnd: () => {} });
  await sleep(900);
  assert.equal(seen.length, 0, "not yet");
  await sleep(500);
  assert.ok(seen.length >= 1, "the lips start by themselves");
  stopSpeaking();
  assert.equal(seen.at(-1), "m");
  stop();
});

test("nothing to say, nothing to move", async () => {
  stopSpeaking();
  const { seen, stop } = watch();
  let ended = 0;
  speak("   ", { onEnd: () => ended++ });
  assert.equal(ended, 1, "an empty message ends at once");
  await sleep(100);
  assert.equal(seen.length, 0);
  stop();
});
