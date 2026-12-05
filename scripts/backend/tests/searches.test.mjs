import { createHash } from "node:crypto";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Browser, PROJECT, adminBrowser, clearAuth, clearFirestore, readDoc, signedUpBrowser } from "./helpers.mjs";

let admin;
const guest = () => new Browser();
const idFor = (term) => createHash("sha256").update(term).digest("hex").slice(0, 24);
const log = (browser, q, results = 3, headers) => browser.post("/api/search/log", { q, results }, headers);
const report = async (days = 0) => (await admin.get(`/api/admin/searches?days=${days}`)).json;

/** Write a document straight into the emulator (as the owner), the way old data would already be there. */
async function writeDoc(path, fields) {
  const res = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, {
    method: "PATCH",
    headers: { authorization: "Bearer owner", "content-type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  assert.ok(res.ok, await res.text());
}
const str = (v) => ({ stringValue: v });
const int = (n) => ({ integerValue: String(n) });
const map = (fields) => ({ mapValue: { fields } });
const daysAgo = (n) => new Date(Date.now() - n * 86_400_000);

before(async () => {
  await clearAuth();
  await clearFirestore();
  admin = await adminBrowser();
});
after(async () => {
  await clearAuth();
  await clearFirestore();
});

describe("what visitors search for", () => {
  test("the same words add up, whatever the case, spacing or punctuation", async () => {
    const v = guest();
    assert.equal((await log(v, "Wooden Blocks", 5)).json.saved, true);
    assert.equal((await log(v, "  wooden   blocks ", 5)).json.saved, true);
    assert.equal((await log(v, "WOODEN BLOCKS!", 0)).json.saved, true);
    const row = (await report()).rows.find((r) => r.term === "wooden blocks");
    assert.ok(row, "the words are listed");
    assert.equal(row.count, 3);
    assert.equal(row.noResults, 1, "one of the three found nothing");
    assert.equal(row.lastResults, 0);
  });

  test("only the words are kept: nothing about the visitor", async () => {
    const doc = await readDoc(`searches/${idFor("wooden blocks")}`);
    assert.deepEqual(Object.keys(doc).sort(), ["count", "daily", "lastAt", "lastResults", "noResults", "term"]);
    assert.doesNotMatch(JSON.stringify(doc), /198\.18|mozilla|undici|node/i, "no address or browser details");
    const today = new Date().toISOString().slice(0, 10);
    assert.deepEqual(doc.daily[today], { n: 3, none: 1 });
  });

  test("searches that look like personal details are not saved", async () => {
    const v = guest();
    for (const q of ["me@example.com", "https://evil.example/x", "www.shop.pk", "0300 1234567", "TT-100241 order", "4111 1111 1111 1111", "a", " ", "!!!", "x".repeat(61)]) {
      const sent = await log(v, q);
      assert.equal(sent.status, 200, q);
      assert.equal(sent.json.saved, false, `"${q}" must not be saved`);
    }
    const terms = (await report()).rows.map((r) => r.term).join("|");
    assert.doesNotMatch(terms, /example|evil|0300|4111|100241|shop/);
  });

  test("a malformed request is refused", async () => {
    assert.equal((await guest().post("/api/search/log", { q: 5, results: 1 })).status, 422);
    assert.equal((await guest().post("/api/search/log", { q: "ok", results: -1 })).status, 422);
    assert.equal((await guest().post("/api/search/log", { q: "ok", results: 1.5 })).status, 422);
    assert.equal((await guest().post("/api/search/log", { q: "ok" })).status, 422);
  });

  test("the report can look at the last week, the last month or all time", async () => {
    const old = daysAgo(40).toISOString();
    await writeDoc(`searches/${idFor("old puzzle")}`, {
      term: str("old puzzle"), count: int(5), noResults: int(2), lastResults: int(0), lastAt: str(old),
      daily: map({ [old.slice(0, 10)]: map({ n: int(5), none: int(2) }) }),
    });
    const mid = daysAgo(20).toISOString();
    const midDay = mid.slice(0, 10);
    await writeDoc(`searches/${idFor("mid robot")}`, {
      term: str("mid robot"), count: int(4), noResults: int(0), lastResults: int(3), lastAt: str(mid),
      daily: map({ [midDay]: map({ n: int(4), none: int(0) }) }),
    });
    const terms = (r) => r.rows.map((x) => x.term);
    const week = await report(7);
    assert.ok(terms(week).includes("wooden blocks"));
    assert.ok(!terms(week).includes("mid robot") && !terms(week).includes("old puzzle"));
    const month = await report(30);
    assert.ok(terms(month).includes("mid robot") && !terms(month).includes("old puzzle"));
    const all = await report(0);
    assert.ok(terms(all).includes("old puzzle"));
    assert.equal(all.rows.find((r) => r.term === "old puzzle").count, 5);
    assert.equal(all.totals.terms, all.rows.length);
    assert.equal(all.totals.searches, all.rows.reduce((n, r) => n + r.count, 0));
    assert.equal((await admin.get("/api/admin/searches?days=999")).json.days, 30, "an odd period falls back to 30 days");
    // the most searched word comes first
    const counts = all.rows.map((r) => r.count);
    assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
  });

  test("only the admin can read, remove or clear the list", async () => {
    const { browser: customer } = await signedUpBrowser();
    for (const b of [guest(), customer]) {
      const status = b === customer ? 403 : 401;
      assert.equal((await b.get("/api/admin/searches")).status, status);
      assert.equal((await b.del(`/api/admin/searches/${idFor("wooden blocks")}`)).status, status);
      assert.equal((await b.del("/api/admin/searches")).status, status);
    }
    assert.ok((await report()).rows.length > 0, "nothing was removed");
  });

  test("the owner can download the list as a spreadsheet, safely", async () => {
    await log(guest(), "=cmd+1 puzzle", 2);
    await log(guest(), "+1 robot kit", 2);
    const csv = await admin.get("/api/admin/searches?days=0&format=csv");
    assert.equal(csv.status, 200);
    assert.match(csv.headers.get("content-type"), /text\/csv/);
    assert.match(csv.text, /^search,times searched,found nothing,products found last time,last searched\r\n/);
    assert.match(csv.text, /"wooden blocks","3","1","0"/);
    // a word that starts like a formula is written as plain text
    assert.doesNotMatch(csv.text, /"[=+@-]/, "no cell starts with a formula character");
    assert.match(csv.text, /"'\+1 robot kit"/);
  });

  test("the owner can remove one word, then empty the whole list", async () => {
    const id = idFor("wooden blocks");
    assert.equal((await admin.del(`/api/admin/searches/${id}`)).status, 200);
    assert.equal((await admin.del(`/api/admin/searches/${id}`)).status, 404);
    assert.ok(!(await report()).rows.some((r) => r.term === "wooden blocks"));
    const cleared = await admin.del("/api/admin/searches");
    assert.equal(cleared.status, 200);
    assert.ok(cleared.json.removed >= 1);
    const after = await report();
    assert.equal(after.rows.length, 0);
    assert.deepEqual(after.totals, { searches: 0, terms: 0, noResults: 0 });
  });

  test("a search can only be logged from this site, and not too often", async () => {
    assert.equal((await log(guest(), "cross site", 2, { "sec-fetch-site": "cross-site", origin: "https://evil.example" })).status, 403);
    const spammer = guest();
    const codes = [];
    for (let i = 0; i < 64; i++) codes.push((await log(spammer, `puzzle ${i}`)).status);
    assert.ok(codes.includes(429), "too many searches from one address are refused");
    assert.equal(codes[0], 200);
  });
});
