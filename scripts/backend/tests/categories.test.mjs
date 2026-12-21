import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Browser, PROJECT, adminBrowser, clearAuth, clearFirestore, productForm, signedUpBrowser } from "./helpers.mjs";

let admin;
const guest = () => new Browser();
const page = async (path) => (await guest().get(path)).text;
const list = async () => (await admin.get("/api/admin/categories")).json;
const find = async (id) => (await list()).categories.find((c) => c.id === id);

const eid = (overrides = {}) => ({
  name: "Eid Gifts",
  blurb: "Gifts that make Eid morning special.",
  guide: ["Pick toys that suit the child's age and keep a favourite for the quiet afternoon.", "We wrap on request."],
  art: "giftbox",
  pal: "berry",
  tint: "#f1d6e1",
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

describe("the starter categories, copied into the database once", () => {
  test("the admin lists them in order, with how many toys each holds", async () => {
    const { categories, hidden } = await list();
    assert.equal(categories.length, 20);
    assert.deepEqual(hidden, []);
    assert.equal(categories[0].id, "educational-toys");
    assert.ok(categories.every((c) => c.custom === undefined && c.modified === undefined), "no category is special any more: they all live in the database");
    const wooden = categories.find((c) => c.id === "wooden-toys");
    assert.ok(wooden.productCount > 3, "the starter toys are counted");
    assert.equal(wooden.pal, "sand");
    assert.equal(wooden.art, "blocks");
  });
});

describe("adding a category", () => {
  test("it is created with an address made from its name, and the shop shows it everywhere", async () => {
    const made = await admin.post("/api/admin/categories", eid());
    assert.equal(made.status, 201, made.text);
    assert.equal(made.json.category.id, "eid-gifts");

    const row = await find("eid-gifts");
    assert.equal(row.name, "Eid Gifts");
    assert.equal(row.productCount, 0);
    assert.equal((await list()).categories.at(-1).id, "eid-gifts", "it is added at the end");

    const cat = await guest().get("/category/eid-gifts");
    assert.equal(cat.status, 200);
    assert.match(cat.text, /Eid Gifts/);
    assert.match(cat.text, /Pick toys that suit the child/);
    assert.match(cat.text, /We wrap on request\./);
    assert.match(await page("/shop"), /href="\/category\/eid-gifts"/);
    assert.match(await page("/"), /Eid Gifts/);
    assert.match(await page("/sitemap.xml"), /\/category\/eid-gifts/);
  });

  test("a toy can be put in it, and then the category page lists the toy", async () => {
    const made = await admin.post("/api/admin/products", productForm({ name: "Eid Gift Hamper", cats: ["eid-gifts"] }));
    assert.equal(made.status, 201, made.text);
    assert.equal((await find("eid-gifts")).productCount, 1);
    assert.match(await page("/category/eid-gifts"), /Eid Gift Hamper/);
    assert.match(await page(`/product/${made.json.product.slug}`), /Eid Gifts/, "the toy's own page names the category");
    const coupon = await admin.post("/api/admin/coupons", { code: "EID10", label: "10% off Eid gifts", type: "percent", value: 10, minSubtotal: 0, active: true, categories: ["eid-gifts"] });
    assert.equal(coupon.status, 201, coupon.text);
  });

  test("a category that does not exist is refused for toys and coupons", async () => {
    const toy = await admin.post("/api/admin/products", productForm({ name: "Lost Toy", cats: ["no-such-category"] }));
    assert.equal(toy.status, 422);
    assert.ok(toy.json.error.fields.cats);
    const coupon = await admin.post("/api/admin/coupons", { code: "NOPE5", label: "5% off nothing", type: "percent", value: 5, minSubtotal: 0, active: true, categories: ["no-such-category"] });
    assert.equal(coupon.status, 422);
    assert.ok(coupon.json.error.fields.categories);
  });

  test("bad details are refused with a message for the field", async () => {
    const bad = await admin.post("/api/admin/categories", eid({ name: "x", art: "not-a-picture", pal: "rainbow", tint: "pink", blurb: "" }));
    assert.equal(bad.status, 422);
    const fields = bad.json.error.fields;
    for (const key of ["name", "art", "pal", "tint", "blurb"]) assert.ok(fields[key], `${key} has a message`);
    assert.equal((await admin.post("/api/admin/categories", eid({ guide: ["", ""] }))).status, 422);
  });

  test("a name that is taken (by a starter category or one of yours) is refused", async () => {
    assert.equal((await admin.post("/api/admin/categories", eid())).status, 409);
    assert.equal((await admin.post("/api/admin/categories", eid({ name: "STEM Toys" }))).status, 409);
    assert.equal((await admin.post("/api/admin/categories", eid({ name: "stem   toys" }))).status, 409);
    const odd = await admin.post("/api/admin/categories", eid({ name: "Arts & Crafts!" }));
    assert.equal(odd.status, 201);
    assert.equal(odd.json.category.id, "arts-and-crafts");
    assert.equal((await admin.del("/api/admin/categories/arts-and-crafts")).status, 200);
  });
});

describe("changing a category", () => {
  test("renaming a category changes its page, menu, filters and search", async () => {
    const saved = await admin.put("/api/admin/categories/stem-toys", { name: "STEM & Robotics", blurb: "Robots, circuits and code." });
    assert.equal(saved.status, 200, saved.text);
    const row = await find("stem-toys");
    assert.equal(row.name, "STEM & Robotics");
    assert.equal(row.art, "gears", "what was not changed stays as it was");
    const html = await page("/category/stem-toys");
    assert.match(html, /STEM &amp; Robotics/);
    assert.match(html, /Robots, circuits and code\./);
    assert.match(await page("/shop"), /STEM &amp; Robotics/);

    assert.equal((await admin.put("/api/admin/categories/stem-toys", { name: "STEM Toys", blurb: "Gears, circuits and code for young engineers." })).status, 200);
    assert.equal((await find("stem-toys")).name, "STEM Toys");
    assert.match(await page("/category/stem-toys"), /STEM Toys/);
    assert.equal((await admin.del("/api/admin/categories/stem-toys")).status, 409, "a category with toys in it cannot be deleted, starter or not");
  });

  test("an unknown category cannot be changed, and an empty change is refused", async () => {
    assert.equal((await admin.put("/api/admin/categories/nothing-here", { name: "Anything" })).status, 404);
    assert.equal((await admin.del("/api/admin/categories/nothing-here")).status, 404);
    assert.equal((await admin.put("/api/admin/categories/stem-toys", {})).status, 422);
    assert.equal((await admin.put("/api/admin/categories/stem-toys", { tint: "nope" })).status, 422);
  });
});

describe("the order of the categories", () => {
  test("the owner's order is used in the shop, the menu and the sitemap", async () => {
    const ids = (await list()).categories.map((c) => c.id);
    const next = ["eid-gifts", ...ids.filter((id) => id !== "eid-gifts")];
    assert.equal((await admin.put("/api/admin/category-order", { ids: next })).status, 200);
    assert.deepEqual((await list()).categories.map((c) => c.id), next);
    const shop = await page("/shop");
    assert.ok(shop.indexOf('href="/category/eid-gifts"') < shop.indexOf('href="/category/educational-toys"'), "the shop lists Eid gifts first");
  });

  test("a list that is not exactly the current categories is refused", async () => {
    const ids = (await list()).categories.map((c) => c.id);
    assert.equal((await admin.put("/api/admin/category-order", { ids: ids.slice(1) })).status, 409);
    assert.equal((await admin.put("/api/admin/category-order", { ids: [...ids, "extra"] })).status, 409);
    assert.equal((await admin.put("/api/admin/category-order", { ids: [...ids.slice(1), ids[1]] })).status, 409);
    assert.equal((await admin.put("/api/admin/category-order", { ids: [] })).status, 422);
  });
});

describe("hiding and deleting", () => {
  test("a hidden category disappears from the shop and its page, and comes back", async () => {
    assert.equal((await admin.put("/api/admin/settings", { hiddenCategories: ["eid-gifts"] })).status, 200);
    assert.equal((await guest().get("/category/eid-gifts")).status, 404);
    assert.doesNotMatch(await page("/shop"), /href="\/category\/eid-gifts"/);
    assert.doesNotMatch(await page("/sitemap.xml"), /\/category\/eid-gifts/);
    assert.equal((await admin.put("/api/admin/settings", { hiddenCategories: [] })).status, 200);
    assert.equal((await guest().get("/category/eid-gifts")).status, 200);
  });

  test("a category with toys in it cannot be deleted; once it is empty it can, and it is gone everywhere", async () => {
    const blocked = await admin.del("/api/admin/categories/eid-gifts");
    assert.equal(blocked.status, 409);
    assert.match(blocked.json.error.message, /1 toy is still in this category/);

    const toy = (await admin.get("/api/admin/products")).json.products.find((p) => p.name === "Eid Gift Hamper");
    const moved = await admin.put(`/api/admin/products/${toy.id}`, productForm({ name: "Eid Gift Hamper", cats: ["gifts-collections"] }));
    assert.equal(moved.status, 200, moved.text);
    assert.equal((await admin.put("/api/admin/settings", { hiddenCategories: ["eid-gifts"] })).status, 200);

    const gone = await admin.del("/api/admin/categories/eid-gifts");
    assert.equal(gone.status, 200, gone.text);
    assert.equal(gone.json.result, "deleted");
    assert.ok(!(await find("eid-gifts")));
    assert.equal((await guest().get("/category/eid-gifts")).status, 404);
    assert.doesNotMatch(await page("/shop"), /eid-gifts/);
    assert.deepEqual((await list()).hidden, [], "the hidden list is tidied up too");
    assert.equal((await list()).categories.length, 20);
    assert.equal((await admin.del("/api/admin/categories/eid-gifts")).status, 404);
  });
});

describe("what is refused, and what is ignored", () => {
  test("only the admin can read or change categories", async () => {
    const { browser: customer } = await signedUpBrowser();
    for (const [b, status] of [[guest(), 401], [customer, 403]]) {
      assert.equal((await b.get("/api/admin/categories")).status, status);
      assert.equal((await b.post("/api/admin/categories", eid({ name: "Sneaky" }))).status, status);
      assert.equal((await b.put("/api/admin/categories/stem-toys", { name: "Hacked" })).status, status);
      assert.equal((await b.del("/api/admin/categories/stem-toys")).status, status);
      assert.equal((await b.put("/api/admin/category-order", { ids: ["a"] })).status, status);
    }
    assert.equal((await guest().post("/api/admin/categories", eid({ name: "Cross" }), { "sec-fetch-site": "cross-site", origin: "https://evil.example" })).status, 403);
    assert.equal((await find("stem-toys")).name, "STEM Toys");
  });

  test("a damaged saved category is ignored, and the starter list is not copied in again", async () => {
    await writeDoc("categories/stem-toys", {
      id: { stringValue: "stem-toys" }, name: { stringValue: "" }, blurb: { stringValue: "x" }, art: { stringValue: "nope" },
      updatedAt: { stringValue: new Date().toISOString() },
    });
    // a record written behind the shop's back is picked up when the shop next refreshes its categories (any admin save does that)
    const ids = (await list()).categories.map((c) => c.id);
    assert.equal(ids.length, 19);
    assert.ok(!ids.includes("stem-toys"));
    assert.equal((await admin.put("/api/admin/category-order", { ids })).status, 200);
    assert.equal((await guest().get("/category/stem-toys")).status, 404, "nothing falls back to a copy in the code");
  });
});

describe("a database from before the move", () => {
  test("an edited category is kept, the missing starter ones are added after it, and it happens only once", async () => {
    await clearFirestore();
    await writeDoc("categories/stem-toys", {
      id: { stringValue: "stem-toys" }, name: { stringValue: "Robots and STEM" }, blurb: { stringValue: "Our own wording." },
      guide: { arrayValue: { values: [{ stringValue: "First paragraph." }, { stringValue: "Second paragraph." }] } },
      art: { stringValue: "gears" }, pal: { stringValue: "ocean" }, tint: { stringValue: "#cfe0ee" },
      custom: { booleanValue: false }, updatedAt: { stringValue: new Date().toISOString() },
    });
    await writeDoc("categories/_order", { ids: { arrayValue: { values: [{ stringValue: "stem-toys" }] } } });

    const first = (await list()).categories;
    assert.equal(first.length, 20);
    assert.equal(first[0].id, "stem-toys", "the owner's order comes first");
    assert.equal(first[0].name, "Robots and STEM", "the owner's edit is not overwritten");
    assert.equal(first[1].id, "educational-toys", "the missing starter ones follow in their usual order");

    assert.equal((await admin.del("/api/admin/categories/gifts-collections")).status, 200);
    assert.equal((await list()).categories.length, 19, "a deleted starter category stays deleted");
  });
});
