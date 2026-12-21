import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Browser, PROJECT, adminBrowser, clearAuth, clearFirestore, signedUpBrowser } from "./helpers.mjs";

let admin;
const guest = () => new Browser();
const page = async (path) => (await guest().get(path)).text;
const list = async () => (await admin.get("/api/admin/collections")).json.collections;
const find = async (id) => (await list()).find((c) => c.id === id);

const gifts = (overrides = {}) => ({
  name: "Eid Gift Guide",
  kicker: "Gifts, wrapped",
  blurb: "Small toys that fit in an Eid envelope pocket and big ones for the afternoon.",
  storyLine: "A gift is the first line of a story.",
  art: "giftbox",
  pal: "berry",
  tint: "#f1d6e1",
  productIds: ["soft-stack-rings", "cloud-rattle-set", "wooden-shape-sorter"],
  ...overrides,
});

/** Write a document straight into the emulator, the way a damaged record would already be there. */
async function writeDoc(path, fields) {
  const res = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, {
    method: "PATCH",
    headers: { authorization: "Bearer owner", "content-type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  assert.ok(res.ok, await res.text());
}

before(async () => {
  await clearAuth();
  await clearFirestore();
  admin = await adminBrowser();
  assert.equal((await admin.post("/api/admin/import", { samples: true })).status, 200);
});
after(async () => {
  await clearAuth();
  await clearFirestore();
});

describe("the starter collections, copied into the database once", () => {
  test("the admin lists them in order, and the shop shows them", async () => {
    const all = await list();
    assert.equal(all.length, 7);
    assert.equal(all[0].id, "the-littles");
    assert.ok(all.every((c) => c.custom === undefined && c.modified === undefined && !c.hidden), "no collection is special any more: they all live in the database");
    const html = await page("/collections");
    assert.match(html, /The Littles/);
    assert.match(html, /Birthday Gift Guide/);
    assert.equal((await guest().get("/collections/the-builders")).status, 200);
  });
});

describe("adding a collection", () => {
  test("it is created with an address made from its name and appears in the shop, the home page and the sitemap", async () => {
    const made = await admin.post("/api/admin/collections", gifts());
    assert.equal(made.status, 201, made.text);
    assert.equal(made.json.collection.id, "eid-gift-guide");
    assert.equal((await list()).at(-1).id, "eid-gift-guide", "it is added at the end");
    const index = await page("/collections");
    assert.match(index, /Eid Gift Guide/);
    assert.match(index, /A gift is the first line of a story\./);
    const own = await guest().get("/collections/eid-gift-guide");
    assert.equal(own.status, 200);
    assert.match(own.text, /Eid Gift Guide/);
    assert.match(own.text, /Small toys that fit in an Eid envelope pocket/);
    assert.match(await page("/sitemap.xml"), /\/collections\/eid-gift-guide/);
  });

  test("the story line is optional", async () => {
    const made = await admin.post("/api/admin/collections", gifts({ name: "No Story Needed", storyLine: "", kicker: "" }));
    assert.equal(made.status, 201, made.text);
    const html = await page("/collections/no-story-needed");
    assert.match(html, /No Story Needed/);
    assert.equal((await admin.del("/api/admin/collections/no-story-needed")).status, 200);
  });

  test("bad details are refused with a message for the field", async () => {
    const bad = await admin.post("/api/admin/collections", gifts({ name: "x", blurb: "", art: "nope", pal: "rainbow", tint: "pink", productIds: [] }));
    assert.equal(bad.status, 422);
    for (const key of ["name", "blurb", "art", "pal", "tint", "productIds"]) assert.ok(bad.json.error.fields[key], `${key} has a message`);
    assert.equal((await admin.post("/api/admin/collections", gifts({ name: "Twice", productIds: ["soft-stack-rings", "soft-stack-rings"] }))).status, 422);
    assert.equal((await admin.post("/api/admin/collections", gifts({ name: "Many", productIds: Array.from({ length: 41 }, (_, i) => `p${i}`) }))).status, 422);
  });

  test("a name that is taken is refused", async () => {
    assert.equal((await admin.post("/api/admin/collections", gifts())).status, 409);
    assert.equal((await admin.post("/api/admin/collections", gifts({ name: "The Builders" }))).status, 409);
  });
});

describe("changing a collection", () => {
  test("the owner picks different toys and a new name; the page follows; a toy that is not on sale is skipped", async () => {
    const saved = await admin.put("/api/admin/collections/eid-gift-guide", { name: "Eid Gifts, Chosen", productIds: ["wooden-shape-sorter", "soft-stack-rings", "a-toy-that-was-deleted"] });
    assert.equal(saved.status, 200, saved.text);
    const html = await page("/collections/eid-gift-guide");
    assert.match(html, /Eid Gifts, Chosen/);
    assert.match(html, /Horizon Beechwood Rainbow|Rainbow/);
  });

  test("renaming a starter collection changes its page, and it can be renamed back", async () => {
    assert.equal((await admin.put("/api/admin/collections/the-builders", { name: "The Makers" })).status, 200);
    assert.equal((await find("the-builders")).name, "The Makers");
    assert.match(await page("/collections/the-builders"), /The Makers/);
    assert.equal((await admin.put("/api/admin/collections/the-builders", { name: "The Builders" })).status, 200);
    assert.match(await page("/collections/the-builders"), /The Builders/);
  });

  test("an unknown collection cannot be changed, and an empty change is refused", async () => {
    assert.equal((await admin.put("/api/admin/collections/nothing-here", { name: "Anything" })).status, 404);
    assert.equal((await admin.del("/api/admin/collections/nothing-here")).status, 404);
    assert.equal((await admin.put("/api/admin/collections/the-littles", {})).status, 422);
  });
});

describe("the order, and switching off", () => {
  test("the owner's order is used on the collections page", async () => {
    const ids = (await list()).map((c) => c.id);
    const next = ["eid-gift-guide", ...ids.filter((id) => id !== "eid-gift-guide")];
    assert.equal((await admin.put("/api/admin/collection-order", { ids: next })).status, 200);
    assert.deepEqual((await list()).map((c) => c.id), next);
    const html = await page("/collections");
    assert.ok(html.indexOf('href="/collections/eid-gift-guide"') < html.indexOf('href="/collections/the-littles"'));
    assert.match(await page("/"), /Eid Gifts, Chosen/, "the home page features the first three collections");
  });

  test("a toy's own page links to the first collection it is in, following that order", async () => {
    const slug = (await guest().get("/api/catalog")).json.products.find((p) => p.id === "soft-stack-rings").slug;
    const html = await page(`/product/${slug}`);
    assert.match(html, /href="\/collections\/eid-gift-guide"[^>]*>Eid Gifts, Chosen</);
  });

  test("a list that is not exactly the current collections is refused", async () => {
    const ids = (await list()).map((c) => c.id);
    assert.equal((await admin.put("/api/admin/collection-order", { ids: ids.slice(1) })).status, 409);
    assert.equal((await admin.put("/api/admin/collection-order", { ids: [...ids, "extra"] })).status, 409);
    assert.equal((await admin.put("/api/admin/collection-order", { ids: [] })).status, 422);
  });

  test("a switched-off collection disappears from the shop and its page, and comes back", async () => {
    assert.equal((await admin.put("/api/admin/collections/eid-gift-guide", { hidden: true })).status, 200);
    assert.equal((await guest().get("/collections/eid-gift-guide")).status, 404);
    assert.doesNotMatch(await page("/collections"), /href="\/collections\/eid-gift-guide"/);
    assert.doesNotMatch(await page("/sitemap.xml"), /\/collections\/eid-gift-guide/);
    assert.equal((await find("eid-gift-guide")).hidden, true);
    assert.equal((await admin.put("/api/admin/collections/eid-gift-guide", { hidden: false })).status, 200);
    assert.equal((await guest().get("/collections/eid-gift-guide")).status, 200);
  });

  test("a starter collection can be switched off and on again", async () => {
    assert.equal((await admin.put("/api/admin/collections/the-littles", { hidden: true })).status, 200);
    assert.equal((await guest().get("/collections/the-littles")).status, 404);
    assert.equal((await admin.put("/api/admin/collections/the-littles", { hidden: false })).status, 200);
    assert.equal((await guest().get("/collections/the-littles")).status, 200);
  });

  test("switching every collection off leaves a friendly page and no empty block on the home page", async () => {
    const ids = (await list()).map((c) => c.id);
    for (const id of ids) assert.equal((await admin.put(`/api/admin/collections/${id}`, { hidden: true })).status, 200);
    const html = await page("/collections");
    assert.match(html, /There are no collections right now/);
    assert.doesNotMatch(await page("/"), /Hand-picked, by age and idea/);
    for (const id of ids) assert.equal((await admin.put(`/api/admin/collections/${id}`, { hidden: false })).status, 200);
    assert.match(await page("/"), /Hand-picked, by age and idea/);
  });
});

describe("deleting, permissions and damaged records", () => {
  test("a collection the owner made can be deleted, and is gone everywhere", async () => {
    const gone = await admin.del("/api/admin/collections/eid-gift-guide");
    assert.equal(gone.status, 200, gone.text);
    assert.equal(gone.json.result, "deleted");
    assert.ok(!(await find("eid-gift-guide")));
    assert.equal((await guest().get("/collections/eid-gift-guide")).status, 404);
    assert.doesNotMatch(await page("/collections"), /eid-gift-guide/);
    assert.equal((await admin.del("/api/admin/collections/eid-gift-guide")).status, 404);
  });

  test("only the admin can read or change collections", async () => {
    const { browser: customer } = await signedUpBrowser();
    for (const [b, status] of [[guest(), 401], [customer, 403]]) {
      assert.equal((await b.get("/api/admin/collections")).status, status);
      assert.equal((await b.post("/api/admin/collections", gifts({ name: "Sneaky" }))).status, status);
      assert.equal((await b.put("/api/admin/collections/the-littles", { name: "Hacked" })).status, status);
      assert.equal((await b.del("/api/admin/collections/the-littles")).status, status);
      assert.equal((await b.put("/api/admin/collection-order", { ids: ["a"] })).status, status);
    }
    assert.equal((await guest().post("/api/admin/collections", gifts({ name: "Cross" }), { "sec-fetch-site": "cross-site", origin: "https://evil.example" })).status, 403);
    assert.equal((await find("the-littles")).name, "The Littles");
  });

  test("a damaged saved collection is ignored, and the starter list is not copied in again", async () => {
    await writeDoc("collections/the-littles", {
      id: { stringValue: "the-littles" }, name: { stringValue: "" }, blurb: { stringValue: "x" }, art: { stringValue: "nope" },
      updatedAt: { stringValue: new Date().toISOString() },
    });
    const ids = (await list()).map((c) => c.id);
    assert.equal(ids.length, 6);
    assert.ok(!ids.includes("the-littles"));
    // a record written behind the shop's back is picked up when the shop next refreshes its collections (any admin save does that)
    assert.equal((await admin.put("/api/admin/collection-order", { ids })).status, 200);
    assert.equal((await guest().get("/collections/the-littles")).status, 404, "nothing falls back to a copy in the code");
  });
});

describe("a database from before the move", () => {
  test("an edited collection is kept, the missing starter ones are added after it, and it happens only once", async () => {
    await clearFirestore();
    await writeDoc("collections/the-builders", {
      id: { stringValue: "the-builders" }, name: { stringValue: "Makers Corner" }, blurb: { stringValue: "Our own wording." },
      kicker: { stringValue: "" }, storyLine: { stringValue: "" }, art: { stringValue: "bricks" }, pal: { stringValue: "primary" }, tint: { stringValue: "#f7d9cf" },
      productIds: { arrayValue: { values: [{ stringValue: "anything" }] } }, hidden: { booleanValue: false },
      custom: { booleanValue: false }, updatedAt: { stringValue: new Date().toISOString() },
    });
    await writeDoc("collections/_order", { ids: { arrayValue: { values: [{ stringValue: "the-builders" }] } } });
    const first = await list();
    assert.equal(first.length, 7);
    assert.equal(first[0].id, "the-builders", "the owner's order comes first");
    assert.equal(first[0].name, "Makers Corner", "the owner's edit is not overwritten");
    assert.equal((await admin.del("/api/admin/collections/the-littles")).status, 200);
    assert.equal((await list()).length, 6, "a deleted starter collection stays deleted");
  });
});
