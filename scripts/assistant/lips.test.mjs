// Tests for Tally's lips: the mouth shapes made from the words she says, and how they are played.
//   npm run test:assistant
import assert from "node:assert/strict";
import { test } from "node:test";
import * as catalog from "@/data/catalog";
import { PRODUCTS } from "@/data/catalog/build";
import { demoBrain, EMPTY_SESSION, STARTER_PROMPTS } from "@/lib/assistant/brain";
import { lipsSay, lipsStop, lipsWord, mouthTimeline, onMouth, setMouth } from "@/lib/assistant/lips";
import { buildTour } from "@/lib/assistant/tour";

const DEFAULT_CATEGORIES = catalog.DEFAULT_CATEGORIES ?? catalog.CATEGORIES;
const byId = new Map(PRODUCTS.map((p) => [p.id, p]));
const SHAPES = ["m", "a", "e", "o"];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const shapes = (text) => mouthTimeline(text).frames.map((f) => f.mouth);

/** every line she really says: the answer and the walk through the toys, for every starter prompt */
async function spokenLines() {
  const lines = [];
  for (const prompt of STARTER_PROMPTS) {
    const reply = await demoBrain({ text: prompt, session: EMPTY_SESSION, products: PRODUCTS, categories: DEFAULT_CATEGORIES });
    for (const stop of buildTour(reply, byId)) lines.push(stop.speech);
  }
  return lines;
}

test("a line with no words keeps the mouth closed", () => {
  for (const text of ["", "   ", "...", "?!"]) {
    const t = mouthTimeline(text);
    assert.deepEqual(
      t.frames.map((f) => f.mouth),
      ["m"],
      JSON.stringify(text)
    );
    assert.equal(t.frames[0].at, 0);
    assert.equal(t.words.length, 0);
  }
});

test("every frame is a real shape, in order of time, and the same shape never follows itself", async () => {
  const lines = [...(await spokenLines()), "Hello there! I'm Tally, your toy guide.", "map help them shape table I", "4,200 rupees", "hmm... shh!"];
  for (const text of lines) {
    const { frames, ms } = mouthTimeline(text);
    assert.equal(frames[0].at, 0, text);
    frames.forEach((f, i) => {
      assert.ok(SHAPES.includes(f.mouth), `${f.mouth} in "${text}"`);
      assert.ok(f.at <= ms, `frame inside the line: "${text}"`);
      if (i) {
        assert.ok(f.at > frames[i - 1].at, `in order of time: "${text}"`);
        assert.notEqual(f.mouth, frames[i - 1].mouth, `a shape that repeats is merged: "${text}"`);
        assert.ok(f.at - frames[i - 1].at >= 45, `no shape is shown for less than 45 ms: "${text}" at ${f.at}`);
      }
    });
  }
});

test("vowels give the shape of the mouth: open, wide and round", () => {
  assert.ok(shapes("cat").includes("a"), "cat is open");
  assert.ok(shapes("bee").includes("e"), "bee is wide");
  assert.ok(shapes("tea").includes("e"), "tea is wide");
  assert.ok(shapes("toy").includes("o"), "toy is round");
  assert.ok(shapes("go").includes("o"), "go is round");
  assert.ok(shapes("on").includes("a"), "on is open, not round");
  assert.ok(shapes("cup").includes("a"), "cup is open, not round");
  assert.ok(shapes("I").includes("a"), "the word I is open");
});

test("m, b and p close the lips before the vowel, and w rounds them", () => {
  assert.deepEqual(mouthTimeline("map").frames.slice(0, 2).map((f) => f.mouth), ["m", "a"]);
  assert.deepEqual(mouthTimeline("bear").frames.slice(0, 2).map((f) => f.mouth), ["m", "e"]);
  assert.deepEqual(mouthTimeline("what").frames.slice(0, 2).map((f) => f.mouth), ["o", "a"]);
  // and at the end of a word that ends in m or p
  assert.equal(shapes("them").at(-1), "m");
  assert.equal(shapes("help").at(-1), "m");
  assert.notEqual(shapes("toys").at(-1), "m");
});

test("commas and full stops are rests, and a full stop is longer", () => {
  const none = mouthTimeline("go go");
  const comma = mouthTimeline("go, go");
  const stop = mouthTimeline("go. go");
  assert.ok(comma.ms >= none.ms + 150, "a comma takes time");
  assert.ok(stop.ms >= comma.ms + 100, "a full stop takes longer than a comma");
  // the rest is a closed mouth between the two words
  assert.deepEqual(shapes("go. go"), ["o", "m", "o"]);
  assert.deepEqual(shapes("go, go"), ["o", "m", "o"]);
  assert.deepEqual(shapes("go go"), ["o", "e", "o"], "no rest: the mouth still moves between two words with the same shape");
});

test("a number is one word, and a long number takes longer than a short one", () => {
  const t = mouthTimeline("Rs 4,200 for it");
  assert.deepEqual(
    t.words.map((w) => w.at),
    [0, 3, 9, 13],
    "Rs, 4,200, for, it"
  );
  assert.ok(mouthTimeline("4,200").ms > mouthTimeline("4").ms * 2);
  assert.ok(mouthTimeline("10,900").ms >= mouthTimeline("4,200").ms);
  // "two thousand" is not one long round mouth
  assert.ok(shapes("2,000").length > 2);
});

test("every word is marked where it starts, so the voice's word marks can be followed", () => {
  const text = "The Wooden Rainbow Stacker. It's for ages 2 to 5 years, and it costs 4,200 rupees.";
  const t = mouthTimeline(text);
  const starts = [...text.matchAll(/[A-Za-z][A-Za-z'’]*|\d[\d,.]*\d|\d/g)].map((m) => m.index);
  assert.deepEqual(
    t.words.map((w) => w.at),
    starts
  );
  t.words.forEach((w, i) => {
    assert.ok(w.time >= 0 && w.time < t.ms);
    if (i) assert.ok(w.time > t.words[i - 1].time, "later words come later");
  });
});

test("a line is paced like speech: about 12 to 16 characters a second, whatever she says", async () => {
  const lines = await spokenLines();
  assert.ok(lines.length >= 8);
  for (const text of lines) {
    const seconds = mouthTimeline(text).ms / 1000;
    const rate = text.length / seconds;
    assert.ok(rate > 10 && rate < 18, `${rate.toFixed(1)} characters a second for "${text}"`);
  }
});

test("the mouth keeps moving through a long line: a change every second at least", async () => {
  for (const text of await spokenLines()) {
    const { frames, ms } = mouthTimeline(text);
    for (let i = 1; i < frames.length; i++) assert.ok(frames[i].at - frames[i - 1].at < 1000, `one shape held too long in "${text}" at ${frames[i - 1].at}`);
    assert.ok(ms - frames[frames.length - 1].at < 1000, `the last shape is held too long in "${text}"`);
  }
});

test("playing: the lips open with the sound, follow the word marks and close when it stops", async () => {
  const seen = [];
  const stop = onMouth((m) => seen.push(m));
  assert.equal(seen[0], "m", "a listener is told the current shape at once");
  lipsStop();
  seen.length = 0;

  lipsSay("Hello there, little one");
  assert.ok(seen.length >= 1 && SHAPES.includes(seen[0]), "the first shape shows at once");
  await sleep(700);
  assert.ok(seen.length >= 3, `shapes keep coming (${seen.length})`);
  assert.ok(seen.every((m) => SHAPES.includes(m)));

  // the voice says the last word now: the lips jump to it
  seen.length = 0;
  lipsWord(20);
  assert.ok(seen.length <= 1);
  lipsStop();
  assert.equal(seen.at(-1) ?? "m", "m", "closed when the sound stops");

  // after stopping nothing moves any more
  seen.length = 0;
  await sleep(300);
  assert.equal(seen.length, 0, "no more shapes after the sound stopped");
  lipsWord(3);
  await sleep(100);
  assert.equal(seen.length, 0, "a late word mark after the end does nothing");
  stop();
  setMouth("a");
  assert.equal(seen.length, 0, "a listener that stopped listening hears nothing");
  setMouth("m");
});

test("a voice slower than the estimate keeps the lips going instead of freezing", async () => {
  const seen = [];
  const stop = onMouth((m) => seen.push(m));
  lipsSay("Hello");
  await sleep(1300);
  lipsStop();
  stop();
  assert.ok(seen.length >= 5, `the short line keeps playing while the voice is still talking (${seen.length})`);
});
