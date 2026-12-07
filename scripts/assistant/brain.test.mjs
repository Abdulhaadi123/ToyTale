// Tests for the assistant's demo brain, run against the real starter catalogue.
//   npm run test:assistant
import assert from "node:assert/strict";
import { test } from "node:test";
import * as catalog from "@/data/catalog";
import { PRODUCTS } from "@/data/catalog/build";
import { demoBrain, EMPTY_SESSION, forSpeech, readSearch, STARTER_PROMPTS } from "@/lib/assistant/brain";

// the shop's starting categories (called CATEGORIES on the static shop, DEFAULT_CATEGORIES once they live in a database)
const DEFAULT_CATEGORIES = catalog.DEFAULT_CATEGORIES ?? catalog.CATEGORIES;

const ask = (text, session = EMPTY_SESSION, products = PRODUCTS) => demoBrain({ text, session, products, categories: DEFAULT_CATEGORIES });
const byId = new Map(PRODUCTS.map((p) => [p.id, p]));
const toys = (r) => r.productIds.map((id) => byId.get(id));
const unit = (p) => p.salePrice ?? p.price;
const read = (text) => readSearch(text, DEFAULT_CATEGORIES);

test("the starter catalogue is what the tests expect", () => {
  assert.equal(PRODUCTS.length, 97);
  assert.equal(DEFAULT_CATEGORIES.length, 20);
});

test("every starter prompt finds toys, and only toys that exist", () => {
  for (const prompt of STARTER_PROMPTS) {
    const r = ask(prompt);
    assert.ok(r.productIds.length >= 1, `"${prompt}" found nothing`);
    assert.ok(r.productIds.length <= 4, `"${prompt}" returned more than one page`);
    for (const id of r.productIds) assert.ok(byId.has(id), `unknown product ${id}`);
    assert.equal(new Set(r.productIds).size, r.productIds.length, "a toy was listed twice");
    assert.equal(r.mood, "happy");
    assert.ok(r.text.length > 10 && r.speech.length > 10);
    assert.ok(r.pickId && r.productIds.includes(r.pickId), `"${prompt}" has no pick among its toys`);
  }
});

test("age is read from many ways of saying it", () => {
  assert.equal(read("a 4 year old").age, 4);
  assert.equal(read("my 4-year-old son").age, 4);
  assert.equal(read("for a four year old").age, 4);
  assert.equal(read("toys for 8+").age, 8);
  assert.equal(read("age 6").age, 6);
  assert.equal(read("3 to 5 years").age, 4);
  assert.equal(read("for a 6 month old baby").age, 0.5);
  assert.equal(read("4 saal ke bachay ke liye").age, 4);
  assert.equal(read("something nice").age, null);
});

test("budget is read from many ways of saying it", () => {
  assert.equal(read("gifts under Rs 5,000").maxPrice, 5000);
  assert.equal(read("under 3k").maxPrice, 3000);
  assert.equal(read("budget 2500").maxPrice, 2500);
  assert.equal(read("5 hazar tak").maxPrice, 5000);
  assert.equal(read("below 1500 rupees").maxPrice, 1500);
  assert.equal(read("over Rs 10,000").minPrice, 10000);
  const between = read("between 2000 and 4000");
  assert.deepEqual([between.minPrice, between.maxPrice], [2000, 4000]);
  const around = read("around 3000");
  assert.ok(around.minPrice < 3000 && around.maxPrice > 3000);
  // numbers that are not money
  assert.equal(read("a 100 piece puzzle").maxPrice, null);
  assert.equal(read("60pc floor puzzle").maxPrice, null);
  assert.equal(read("for my 5 year old").maxPrice, null);
});

test("the topic is read from the words", () => {
  assert.deepEqual(read("wooden puzzles").categoryIds.sort(), ["puzzle-games", "wooden-toys"]);
  assert.deepEqual(read("STEM kits").categoryIds.sort(), ["kids-learning-kits", "stem-toys"]);
  assert.ok(read("baby toys").categoryIds.includes("baby-toddler"));
  assert.ok(read("a remote control car").categoryIds.includes("remote-control-toys"));
  assert.deepEqual(read("best sellers").words, []);
  assert.equal(read("cheapest").sort, "cheapest");
  assert.equal(read("what's on sale").sale, true);
});

test("budget and age are respected when there is a match", () => {
  const r = ask("remote control car for 8 year old under Rs 8,000");
  assert.ok(r.productIds.length >= 1);
  for (const p of toys(r)) {
    assert.ok(unit(p) <= 8000, `${p.name} is over budget`);
    assert.ok(p.ageMin <= 8 && 8 <= p.ageMax, `${p.name} is not for 8`);
    assert.equal(p.categories[0], "remote-control-toys", `${p.name} is not a remote control toy`);
  }
  const wide = ask("gifts under 3000 rupees");
  for (const p of toys(wide)) assert.ok(unit(p) <= 3000);
});

test("'show more' gives new toys until they run out", () => {
  let r = ask("wooden puzzles for a 4 year old");
  const seen = new Set(r.productIds);
  assert.ok(r.hasMore);
  let rounds = 0;
  while (r.hasMore && rounds++ < 20) {
    r = ask("show more", r.session);
    assert.ok(r.productIds.length >= 1);
    for (const id of r.productIds) {
      assert.ok(!seen.has(id), `${id} was shown twice`);
      seen.add(id);
    }
  }
  assert.ok(rounds < 20, "never ran out");
  assert.equal(r.pickId, undefined, "'show more' should not name a new favourite");
  const end = ask("show more", r.session);
  assert.equal(end.productIds.length, 0);
  assert.equal(end.mood, "calm");
});

test("'cheaper' keeps the topic and puts the lowest prices first", () => {
  const first = ask("wooden puzzles for a 4 year old");
  const cheaper = ask("cheaper", first.session);
  assert.ok(cheaper.productIds.length >= 2);
  const prices = toys(cheaper).map(unit);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  assert.ok(cheaper.understood.some((x) => x.startsWith("Age 4")), "the age was forgotten");
  assert.ok(cheaper.understood.includes("Cheapest first"));
});

test("filler words such as 'ones' and 'things' are not a kind of toy", () => {
  const first = ask("wooden puzzles for a 4 year old");
  for (const phrase of ["show me cheaper ones", "cheaper things please", "any cheaper stuff", "show me some cheaper items"]) {
    const r = ask(phrase, first.session);
    assert.ok(!r.understood.some((x) => /ones|things|stuff|items/i.test(x)), `${phrase}: ${r.understood.join(", ")}`);
    assert.ok(!/\b(ones|things|stuff|items) toys\b/i.test(r.text), `${phrase}: ${r.text}`);
    assert.ok(r.understood.some((x) => x.startsWith("Age 4")), `${phrase}: the topic was forgotten`);
    assert.ok(r.understood.includes("Cheapest first"));
  }
});

test("a budget alone keeps the earlier topic", () => {
  const first = ask("remote control toys");
  const budget = ask("under 7000", first.session);
  assert.ok(budget.productIds.length >= 1);
  for (const p of toys(budget)) {
    assert.ok(unit(p) <= 7000);
    assert.equal(p.categories[0], "remote-control-toys");
  }
});

test("a new topic starts a new search", () => {
  const first = ask("wooden puzzles");
  const next = ask("baby toys", first.session);
  assert.ok(toys(next).every((p) => p.categories.includes("baby-toddler")));
});

test("when nothing fits the budget it says so and shows the closest", () => {
  const r = ask("robot kit under Rs 200");
  assert.ok(r.productIds.length >= 1);
  assert.match(r.text, /budget/i);
});

test("a message that finds nothing is honest about it", () => {
  const r = ask("xyzzy plugh");
  assert.equal(r.productIds.length, 0);
  assert.equal(r.mood, "oops");
  assert.ok(r.suggestions.length >= 2);
});

test("greetings, thanks and help do not search", () => {
  for (const text of ["hello", "hi there", "salam", "thank you", "what can you do"]) {
    const r = ask(text);
    assert.equal(r.productIds.length, 0, text);
    assert.ok(r.suggestions.length >= 1, text);
  }
  assert.equal(ask("").mood, "oops");
});

test("only toys in stock are suggested while others are available", () => {
  const sold = new Set(PRODUCTS.filter((p) => p.categories[0] === "stem-toys").slice(0, 2).map((p) => p.id));
  const products = PRODUCTS.map((p) => (sold.has(p.id) ? { ...p, stock: 0 } : p));
  const r = ask("stem toys", EMPTY_SESSION, products);
  assert.ok(r.productIds.length >= 1);
  for (const id of r.productIds) assert.ok(!sold.has(id), `${id} is sold out`);
});

test("the brain follows the live catalogue, not the starter one", () => {
  const r = ask("baby toys", EMPTY_SESSION, []);
  assert.equal(r.productIds.length, 0);
  assert.equal(r.mood, "oops");
});

test("the spoken version reads prices and symbols naturally", () => {
  assert.equal(forSpeech("Under Rs 5,000 for baby & toddler toys"), "Under 5,000 rupees for baby and toddler toys");
  assert.equal(forSpeech("Ages 3 – 8"), "Ages 3 to 8");
  // a comma or full stop after an amount belongs to the sentence, not to the number
  assert.equal(forSpeech("on sale at Rs 4,200, down from Rs 4,900."), "on sale at 4,200 rupees, down from 4,900 rupees.");
  assert.equal(forSpeech("Rs 950, Rs 1,200 and Rs 12,500."), "950 rupees, 1,200 rupees and 12,500 rupees.");
  const r = ask("gifts under Rs 5,000");
  assert.ok(!r.speech.includes("Rs"));
  assert.ok(!r.speech.includes("&"));
});

test("the session is never changed in place", () => {
  const before = JSON.stringify(EMPTY_SESSION);
  const r = ask("wooden puzzles");
  ask("show more", r.session);
  assert.equal(JSON.stringify(EMPTY_SESSION), before);
  assert.ok(r.session.shown.length >= 1);
});
