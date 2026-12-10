import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Browser, adminBrowser, clearAuth, clearFirestore, orderBody, readDoc, signedUpBrowser } from "./helpers.mjs";

let admin;
const guest = () => new Browser();
const catalog = async () => (await guest().get("/api/catalog")).json.products;
const product = async (id) => (await catalog()).find((p) => p.id === id);
const PAGE = "/product/soft-stack-rings-tower"; // the Soft Stack Rings Tower (id: soft-stack-rings)

const review = (overrides = {}) => ({ productId: "soft-stack-rings", rating: 5, name: "Amna Tariq", city: "Lahore", title: "A lovely rainbow", body: "My daughter stacks it every single morning and it has survived two toddlers.", ...overrides });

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

describe("product reviews", () => {
  test("a review waits for approval, then shows on the page and sets the rating", async () => {
    const sent = await guest().post("/api/reviews", review());
    assert.equal(sent.status, 201, sent.text);
    assert.doesNotMatch((await guest().get(PAGE)).text, /A lovely rainbow/, "nobody sees it before it is approved");

    const list = (await admin.get("/api/admin/reviews")).json.reviews;
    assert.equal(list.length, 1);
    assert.equal(list[0].status, "pending");
    assert.equal(list[0].author, "Amna Tariq");
    assert.equal(list[0].verified, false);

    const approved = await admin.patch(`/api/admin/reviews/${list[0].id}`, { status: "approved" });
    assert.equal(approved.status, 200, approved.text);
    assert.match((await guest().get(PAGE)).text, /A lovely rainbow/);
    const p = await product("soft-stack-rings");
    assert.equal(p.rating, 5);
    assert.equal(p.reviewCount, 1, "the starter sample numbers are replaced by the real ones");
  });

  test("ratings are averaged from the approved reviews and follow every change", async () => {
    await guest().post("/api/reviews", review({ rating: 3, title: "Fine but pricey", body: "Nice finish. A little expensive for what it is, though the quality shows." }));
    const pending = (await admin.get("/api/admin/reviews")).json.reviews.find((r) => r.title === "Fine but pricey");
    await admin.patch(`/api/admin/reviews/${pending.id}`, { status: "approved" });
    let p = await product("soft-stack-rings");
    assert.equal(p.rating, 4);
    assert.equal(p.reviewCount, 2);

    await admin.patch(`/api/admin/reviews/${pending.id}`, { status: "hidden" });
    p = await product("soft-stack-rings");
    assert.equal(p.rating, 5);
    assert.equal(p.reviewCount, 1);
    assert.doesNotMatch((await guest().get(PAGE)).text, /Fine but pricey/);

    assert.equal((await admin.del(`/api/admin/reviews/${pending.id}`)).status, 200);
    assert.equal((await admin.del(`/api/admin/reviews/${pending.id}`)).status, 404);
  });

  test("a review is checked, and bots and strangers are kept out", async () => {
    for (const bad of [{ rating: 0 }, { rating: 6 }, { rating: 4.5 }, { name: "" }, { body: "too short" }, { productId: "" }]) {
      assert.equal((await guest().post("/api/reviews", review(bad))).status, 422, JSON.stringify(bad));
    }
    assert.equal((await guest().post("/api/reviews", review({ productId: "no-such-toy" }))).status, 404);
    const before = (await admin.get("/api/admin/reviews")).json.reviews.length;
    assert.equal((await guest().post("/api/reviews", review({ website: "http://spam.example" }))).status, 201, "a bot is told all is well");
    assert.equal((await admin.get("/api/admin/reviews")).json.reviews.length, before, "but nothing is stored");
    assert.equal((await guest().post("/api/reviews", review(), { "sec-fetch-site": "cross-site", origin: "https://evil.example" })).status, 403);
  });

  test("reviews are limited per visitor", async () => {
    const b = guest();
    const codes = [];
    for (let i = 0; i < 9; i++) codes.push((await b.post("/api/reviews", review({ title: `Spam ${i}` }))).status);
    assert.ok(codes.includes(429));
  });

  test("a customer who bought the toy gets a verified label", async () => {
    const { browser: ann, customer } = await signedUpBrowser();
    const placed = await ann.post("/api/orders", orderBody({ lines: [{ productId: "cloud-rattle-set", quantity: 1 }], customer: { name: "Ann", email: customer.email, phone: "0300 1234567" } }));
    assert.equal(placed.status, 201, placed.text);
    await ann.post("/api/reviews", review({ productId: "cloud-rattle-set", title: "Before delivery" }));
    await admin.patch(`/api/admin/orders/${placed.json.order.id}`, { status: "delivered" });
    await ann.post("/api/reviews", review({ productId: "cloud-rattle-set", title: "After delivery" }));
    const all = (await admin.get("/api/admin/reviews")).json.reviews.filter((r) => r.productId === "cloud-rattle-set");
    assert.equal(all.find((r) => r.title === "Before delivery").verified, false, "not delivered yet");
    assert.equal(all.find((r) => r.title === "After delivery").verified, true);
  });

  test("only the admin can moderate", async () => {
    const { browser: customer } = await signedUpBrowser();
    assert.equal((await guest().get("/api/admin/reviews")).status, 401);
    assert.equal((await customer.get("/api/admin/reviews")).status, 403);
    assert.equal((await customer.patch("/api/admin/reviews/x", { status: "approved" })).status, 403);
    assert.equal((await customer.del("/api/admin/reviews/x")).status, 403);
    assert.equal((await admin.patch("/api/admin/reviews/missing", { status: "approved" })).status, 404);
    assert.equal((await admin.patch("/api/admin/reviews/missing", { status: "nonsense" })).status, 422);
  });
});

describe("sample content", () => {
  test("can be removed in one go, and real ratings stay", async () => {
    assert.equal((await admin.get("/api/admin/settings")).json.settings.sampleContent, true);
    const cube = await product("wooden-shape-sorter");
    assert.ok(cube.rating > 0 && cube.reviewCount > 0, "the starter toys carry sample ratings");
    assert.match((await guest().get("/")).text, /Played with, and loved/);

    assert.equal((await guest().post("/api/admin/sample-content", {})).status, 401);
    const res = await admin.post("/api/admin/sample-content", {});
    assert.equal(res.status, 200, res.text);
    assert.ok(res.json.removed.products > 50);

    assert.equal((await admin.get("/api/admin/settings")).json.settings.sampleContent, false);
    const after = await product("wooden-shape-sorter");
    assert.equal(after.rating, 0);
    assert.equal(after.reviewCount, 0);
    const real = await product("soft-stack-rings");
    assert.equal(real.rating, 5, "a toy with a real review keeps its real rating");
    assert.equal(real.reviewCount, 1);
    assert.doesNotMatch((await guest().get("/")).text, /Played with, and loved/, "the made-up testimonials are gone from the home page");

    const again = await admin.post("/api/admin/sample-content", {});
    assert.equal(again.json.removed.products, 0, "doing it twice changes nothing");
  });
});

describe("newsletter", () => {
  test("joining, twice, and bad addresses", async () => {
    const one = await guest().post("/api/newsletter", { email: "Reader@Example.com " });
    assert.equal(one.status, 200, one.text);
    const first = (await admin.get("/api/admin/subscribers")).json.subscribers.find((s) => s.email === "reader@example.com");
    assert.ok(first);
    assert.equal((await guest().post("/api/newsletter", { email: "reader@example.com" })).status, 200);
    const list = (await admin.get("/api/admin/subscribers")).json.subscribers.filter((s) => s.email === "reader@example.com");
    assert.equal(list.length, 1, "no duplicates");
    assert.equal(list[0].subscribedAt, first.subscribedAt, "the first date is kept");
    assert.equal((await guest().post("/api/newsletter", { email: "nope" })).status, 422);
    assert.equal((await guest().post("/api/newsletter", { email: "bot@example.com", website: "http://spam" })).status, 200);
    assert.ok(!(await admin.get("/api/admin/subscribers")).json.subscribers.some((s) => s.email === "bot@example.com"));
  });

  test("the owner can download the list and remove an address; it is limited", async () => {
    const csv = await admin.get("/api/admin/subscribers?format=csv");
    assert.equal(csv.status, 200);
    assert.match(csv.text, /^email,subscribed,source\r\n/);
    assert.match(csv.text, /"reader@example.com"/);
    const id = (await admin.get("/api/admin/subscribers")).json.subscribers.find((s) => s.email === "reader@example.com").id;
    assert.equal((await admin.del(`/api/admin/subscribers/${id}`)).status, 200);
    assert.equal((await admin.del(`/api/admin/subscribers/${id}`)).status, 404);
    assert.equal((await guest().get("/api/admin/subscribers")).status, 401);

    const b = guest();
    const codes = [];
    for (let i = 0; i < 12; i++) codes.push((await b.post("/api/newsletter", { email: `bulk${i}@example.com` })).status);
    assert.ok(codes.includes(429));
  });

  test("an account's newsletter choice joins and leaves the list", async () => {
    const { browser, customer } = await signedUpBrowser({ newsletter: true });
    const emails = async () => (await admin.get("/api/admin/subscribers")).json.subscribers.map((s) => s.email);
    assert.ok((await emails()).includes(customer.email), "signing up with the box ticked joins the list");
    assert.equal((await browser.patch("/api/account", { newsletter: false })).status, 200);
    assert.ok(!(await emails()).includes(customer.email), "turning it off leaves the list");
    assert.equal((await browser.patch("/api/account", { newsletter: true })).status, 200);
    assert.ok((await emails()).includes(customer.email));
  });
});

describe("contact messages", () => {
  const message = (o = {}) => ({ name: "Hina", email: "hina@example.com", topic: "Gift ideas", message: "Which toy would suit a four year old who loves building?", ...o });

  test("a message is saved for the shop owner", async () => {
    const res = await guest().post("/api/contact", message());
    assert.equal(res.status, 200, res.text);
    assert.equal(res.json.delivered, true, "it really reached the shop");
    const list = (await admin.get("/api/admin/messages")).json.messages;
    const mine = list.find((m) => m.email === "hina@example.com");
    assert.equal(mine.status, "new");
    assert.equal(mine.topic, "Gift ideas");

    assert.equal((await admin.patch(`/api/admin/messages/${mine.id}`, { status: "done" })).json.message.status, "done");
    assert.equal((await admin.del(`/api/admin/messages/${mine.id}`)).status, 200);
    assert.equal((await admin.del(`/api/admin/messages/${mine.id}`)).status, 404);
  });

  test("bad messages are refused, bots are ignored, and only the admin reads them", async () => {
    assert.equal((await guest().post("/api/contact", message({ topic: "Free money" }))).status, 422);
    assert.equal((await guest().post("/api/contact", message({ message: "short" }))).status, 422);
    assert.equal((await guest().post("/api/contact", message({ email: "x" }))).status, 422);
    const before = (await admin.get("/api/admin/messages")).json.messages.length;
    assert.equal((await guest().post("/api/contact", message({ website: "http://spam" }))).status, 200);
    assert.equal((await admin.get("/api/admin/messages")).json.messages.length, before);
    const { browser: customer } = await signedUpBrowser();
    assert.equal((await guest().get("/api/admin/messages")).status, 401);
    assert.equal((await customer.get("/api/admin/messages")).status, 403);
  });
});

describe("wishlist and customers", () => {
  test("a signed-in customer's wishlist is saved with the account", async () => {
    const { browser, customer } = await signedUpBrowser();
    assert.equal((await guest().get("/api/account/wishlist")).status, 401);
    assert.deepEqual((await browser.get("/api/account/wishlist")).json.ids, []);
    const put = await browser.put("/api/account/wishlist", { ids: ["soft-stack-rings", "wooden-shape-sorter", "soft-stack-rings"] });
    assert.equal(put.status, 200, put.text);
    assert.deepEqual(put.json.ids, ["soft-stack-rings", "wooden-shape-sorter"], "duplicates are dropped and the order is kept");
    assert.deepEqual((await browser.get("/api/account/wishlist")).json.ids, ["soft-stack-rings", "wooden-shape-sorter"]);
    assert.equal((await browser.put("/api/account/wishlist", { ids: "nope" })).status, 422);
    assert.equal((await browser.put("/api/account/wishlist", { ids: Array.from({ length: 300 }, (_, i) => `p${i}`) })).status, 422);
    // another account has its own list
    const { browser: other } = await signedUpBrowser();
    assert.deepEqual((await other.get("/api/account/wishlist")).json.ids, []);
    void customer;
  });

  test("the owner sees every account", async () => {
    const { customer } = await signedUpBrowser({ name: "Zara Ahmed" });
    const list = await admin.get("/api/admin/customers");
    assert.equal(list.status, 200);
    const row = list.json.customers.find((c) => c.email === customer.email);
    assert.equal(row.name, "Zara Ahmed");
    assert.ok(row.createdAt);
    assert.equal(row.password, undefined, "no secrets");
    const { browser } = await signedUpBrowser();
    assert.equal((await browser.get("/api/admin/customers")).status, 403);
    assert.equal((await guest().get("/api/admin/customers")).status, 401);
    assert.ok(await readDoc("settings/store"));
  });
});
