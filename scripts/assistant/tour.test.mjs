// Tests for the walk-through: how an answer becomes the list of stops Tally shows and says, one toy at a time.
//   npm run test:assistant
import assert from "node:assert/strict";
import { test } from "node:test";
import * as catalog from "@/data/catalog";
import { PRODUCTS } from "@/data/catalog/build";
import { demoBrain, EMPTY_SESSION, forSpeech, STARTER_PROMPTS } from "@/lib/assistant/brain";
import { buildTour, describeToy, spokenAge } from "@/lib/assistant/tour";

const DEFAULT_CATEGORIES = catalog.DEFAULT_CATEGORIES ?? catalog.CATEGORIES;
const byId = new Map(PRODUCTS.map((p) => [p.id, p]));
const ask = (text) => demoBrain({ text, session: EMPTY_SESSION, products: PRODUCTS, categories: DEFAULT_CATEGORIES });
const onSale = PRODUCTS.find((p) => p.salePrice);
const full = PRODUCTS.filter((p) => !p.salePrice);

test("ages are spoken the way a person would say them", () => {
  assert.equal(spokenAge("6m – 3 yrs"), "6 months to 3 years");
  assert.equal(spokenAge("3m – 3 yrs"), "3 months to 3 years");
  assert.equal(spokenAge("8+ yrs"), "8 years and up");
  assert.equal(spokenAge("6+ yrs"), "6 years and up");
  assert.equal(spokenAge("2 – 5 yrs"), "2 to 5 years");
  assert.equal(spokenAge("1 – 3.5 yrs"), "1 to 3.5 years");
  assert.equal(spokenAge("0–12 months"), "0 to 12 months");
  assert.equal(spokenAge("0 – 8 yrs"), "0 to 8 years");
});

test("every age label in the catalogue is spoken without abbreviations or symbols", () => {
  for (const label of new Set(PRODUCTS.map((p) => p.ageLabel))) {
    const said = spokenAge(label);
    assert.ok(said.length > 0, `"${label}" came out empty`);
    assert.doesNotMatch(said, /\byrs?\b/i, `"${label}" still says yrs: "${said}"`);
    assert.doesNotMatch(said, /\d\s*m\b/, `"${label}" still says m: "${said}"`);
    assert.doesNotMatch(said, /[–—+]|\s-\s/, `"${label}" still has a symbol: "${said}"`);
    assert.doesNotMatch(said, /\s{2,}/, `"${label}" has a double space: "${said}"`);
  }
});

test("a toy is described with its name, its price and its ages", () => {
  const toy = full[0];
  const d = describeToy(toy, "Next");
  assert.ok(d.line.startsWith(`Next, the ${toy.name}, at Rs `), d.line);
  assert.ok(d.line.endsWith(`For ages ${toy.ageLabel}.`), d.line);
  // spoken, the price is "… rupees" and the ages are written out
  assert.match(d.speech, /\d rupees\./);
  assert.doesNotMatch(d.speech, /Rs\b/);
  assert.ok(d.speech.endsWith(`For ages ${spokenAge(toy.ageLabel)}.`), d.speech);
});

test("a toy on sale says what it costs now and what it cost before", () => {
  assert.ok(onSale, "the starter catalogue has no toy on sale");
  const d = describeToy(onSale, "Then");
  assert.ok(d.line.startsWith(`Then the ${onSale.name}, on sale at Rs `), d.line);
  assert.match(d.line, /, down from Rs [\d,]+\./);
  assert.match(d.speech, /on sale at [\d,]+ rupees, down from [\d,]+ rupees\./);
  assert.ok(d.line.indexOf(String(onSale.salePrice).replace(/(\d)(?=(\d{3})+$)/g, "$1,")) < d.line.indexOf("down from"), "the sale price comes first");
});

test("each lead reads naturally", () => {
  const toy = full[1];
  assert.ok(describeToy(toy, "First").line.startsWith(`First, the ${toy.name}`));
  assert.ok(describeToy(toy, "Next").line.startsWith(`Next, the ${toy.name}`));
  assert.ok(describeToy(toy, "Then").line.startsWith(`Then the ${toy.name}`));
  assert.ok(describeToy(toy, "Last").line.startsWith(`And last, the ${toy.name}`));
});

test("an answer without toys is one stop with no toy in front", () => {
  const stops = buildTour({ text: "Tell me who it's for & what to spend." }, byId);
  assert.equal(stops.length, 1);
  assert.equal(stops[0].productId, null);
  assert.equal(stops[0].line, "Tell me who it's for & what to spend.");
  assert.equal(stops[0].speech, forSpeech("Tell me who it's for & what to spend."));
  // a brain's own spoken version wins over the generated one
  const own = buildTour({ text: "Rs 3,000 it is.", speech: "Three thousand rupees it is.", productIds: [] }, byId);
  assert.equal(own[0].speech, "Three thousand rupees it is.");
});

test("toys that are no longer in the catalogue are skipped", () => {
  const [a, b] = full;
  const stops = buildTour({ text: "Here you go.", productIds: ["gone-1", a.id, "gone-2", b.id] }, byId);
  assert.deepEqual(stops.map((s) => s.productId), [a.id, b.id]);
  const none = buildTour({ text: "Nothing left.", productIds: ["gone-1", "gone-2"], pickId: "gone-1" }, byId);
  assert.equal(none.length, 1);
  assert.equal(none[0].productId, null);
  assert.equal(none[0].line, "Nothing left.");
});

test("her pick comes first and her answer is said about it", () => {
  const [a, b, c] = full;
  const stops = buildTour({ text: "I'd go with this one.", speech: "I'd go with this one.", productIds: [a.id, b.id, c.id], pickId: c.id }, byId);
  assert.deepEqual(stops.map((s) => s.productId), [c.id, a.id, b.id]);
  // the first stop is her answer, word for word; the pick is not described a second time
  assert.equal(stops[0].line, "I'd go with this one.");
  assert.equal(stops[0].speech, "I'd go with this one.");
  assert.ok(!stops[0].line.includes("First, the"), stops[0].line);
  assert.ok(stops[1].line.startsWith(`Next, the ${a.name}`), stops[1].line);
  assert.ok(stops[2].line.startsWith(`And last, the ${b.name}`), stops[2].line);
});

test("without a pick, the first toy is described inside the first stop", () => {
  const [a, b] = full;
  const stops = buildTour({ text: "Here are two more.", productIds: [a.id, b.id] }, byId);
  assert.deepEqual(stops.map((s) => s.productId), [a.id, b.id]);
  assert.ok(stops[0].line.startsWith("Here are two more. First, the "), stops[0].line);
  assert.ok(stops[0].line.includes(a.name));
  assert.ok(stops[0].speech.startsWith("Here are two more. First, the "), stops[0].speech);
  // two toys: the second is simply "Next" (there is no "last" of one)
  assert.ok(stops[1].line.startsWith(`Next, the ${b.name}`), stops[1].line);
});

test("a single toy is one stop", () => {
  const [a] = full;
  assert.equal(buildTour({ text: "This one.", productIds: [a.id], pickId: a.id }, byId).length, 1);
  assert.equal(buildTour({ text: "This one.", productIds: [a.id] }, byId).length, 1);
});

test("the leads run Next, Then, then Last for a longer list", () => {
  const four = full.slice(0, 4);
  const stops = buildTour({ text: "Four ideas.", productIds: four.map((p) => p.id), pickId: four[0].id }, byId);
  assert.equal(stops.length, 4);
  assert.deepEqual(
    stops.slice(1).map((s) => s.line.split(" the ")[0]),
    ["Next,", "Then", "And last,"],
  );
});

test("every toy is introduced exactly once, and a stop never repeats another's toy", () => {
  for (const prompt of STARTER_PROMPTS) {
    const r = ask(prompt);
    const stops = buildTour(r, byId);
    assert.equal(stops.length, r.productIds.length, `"${prompt}": one stop per toy`);
    assert.deepEqual([...stops.map((s) => s.productId)].sort(), [...r.productIds].sort(), `"${prompt}": the stops cover the toys`);
    assert.equal(new Set(stops.map((s) => s.productId)).size, stops.length);
    assert.equal(stops[0].productId, r.pickId, `"${prompt}": her pick is in front first`);
    assert.equal(stops[0].line, r.text, `"${prompt}": the first stop is her answer`);
    assert.equal(stops[0].speech, r.speech);
    for (const s of stops) {
      assert.ok(s.line.length > 0 && s.speech.length > 0);
      assert.doesNotMatch(s.speech, /\bRs\b|&|–/, `"${prompt}": spoken text still has a symbol: ${s.speech}`);
    }
    // each toy's name is said once, in its own stop (the pick's name is in her answer instead)
    for (const s of stops.slice(1)) assert.ok(s.line.includes(byId.get(s.productId).name), s.line);
  }
});

test("a stored message works as a source too", () => {
  // the panel builds stops from the saved message (id, role, time … on top of the same fields)
  const r = ask(STARTER_PROMPTS[0]);
  const message = { id: "m1", role: "tally", at: 0, ...r };
  assert.deepEqual(buildTour(message, byId), buildTour(r, byId));
});
