import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Browser, TINY_PNG, adminBrowser, clearAuth, clearFirestore, productForm, readDoc, signedUpBrowser } from "./helpers.mjs";

let admin;
before(async () => {
  await clearAuth();
  await clearFirestore();
  admin = await adminBrowser();
});
after(async () => {
  await clearAuth();
  await clearFirestore();
});

const publicProducts = async () => (await new Browser().get("/api/catalog")).json.products;

describe("who may use the admin routes", () => {
  test("nobody signed in, and ordinary customers, are turned away", async () => {
    const anon = new Browser();
    for (const [method, path] of [["get", "/api/admin/products"], ["post", "/api/admin/products"], ["put", "/api/admin/settings"], ["post", "/api/admin/import"]]) {
      const res = await anon[method](path, method === "get" ? undefined : {});
      assert.equal(res.status, 401, `${method} ${path}`);
    }
    const { browser: customer } = await signedUpBrowser();
    for (const [method, path] of [["get", "/api/admin/products"], ["post", "/api/admin/products"], ["post", "/api/admin/import"], ["del", "/api/admin/products/anything"]]) {
      const res = await customer[method](path, method === "get" ? undefined : productForm());
      assert.equal(res.status, 403, `${method} ${path}`);
      assert.equal(res.json.error.code, "forbidden");
    }
  });
});

describe("before the starter products are imported", () => {
  test("a live shop shows only what is in its database, never the sample catalogue, and never the six made-up story toys", async () => {
    const list = await admin.get("/api/admin/products");
    assert.equal(list.status, 200);
    assert.equal(list.json.imported, false);
    assert.deepEqual(list.json.products, []);
    const shop = await publicProducts();
    assert.equal(shop.length, 0, "nothing is shown until the shop has toys of its own");
  });
});

describe("importing the starter data", () => {
  test("copies the 97 products, the live coupons and the settings, and can be repeated safely", async () => {
    const first = await admin.post("/api/admin/import", { samples: true });
    assert.equal(first.status, 200);
    assert.deepEqual(first.json.result.products, { created: 97, skipped: 0, replaced: 0 });
    assert.equal(first.json.result.coupons.created, 4);
    assert.equal(first.json.result.settingsCreated, true);

    const rainbow = await readDoc("products/rainbow-stacker");
    assert.equal(rainbow.name, "Horizon Beechwood Rainbow");
    assert.equal(rainbow.published, true);
    assert.equal(typeof rainbow.stock, "number");
    assert.ok(rainbow.createdAt.match(/^\d{4}-\d{2}-\d{2}$/));
    assert.ok((await readDoc("coupons/WELCOME10")).active);
    assert.equal((await readDoc("coupons/EXPIRED20")), null, "the sample 'ended' coupon is not imported");
    assert.equal((await readDoc("settings/store")).freeShippingThreshold, 5000);

    const again = await admin.post("/api/admin/import", { samples: true });
    assert.deepEqual(again.json.result.products, { created: 0, skipped: 97, replaced: 0 });
    assert.equal(again.json.result.settingsCreated, false);
  });

  test("the shop and the admin now read the stored products", async () => {
    const list = await admin.get("/api/admin/products");
    assert.equal(list.json.imported, true);
    assert.equal(list.json.products.length, 97);
    assert.equal((await publicProducts()).length, 91, "the shop shows the 91 sample toys; the six made-up story toys are stored but never shown");
    assert.equal((await publicProducts()).some((p) => p.hasStory), false);
  });

  test("an import never overwrites later edits unless asked to", async () => {
    await admin.patch("/api/admin/products/sensory-cube", { stock: 3 });
    await admin.post("/api/admin/import", { samples: true });
    assert.equal((await readDoc("products/sensory-cube")).stock, 3, "the edit survived a second import");
    const reset = await admin.post("/api/admin/import", { samples: true, overwrite: true });
    assert.equal(reset.json.result.products.replaced, 97);
    assert.notEqual((await readDoc("products/sensory-cube")).stock, 3, "overwrite restores the starter version");
  });

  test("without samples, products start with no ratings", async () => {
    await admin.post("/api/admin/import", { samples: false, overwrite: true });
    const doc = await readDoc("products/rainbow-stacker");
    assert.equal(doc.rating, 0);
    assert.equal(doc.reviews, 0);
    const shop = await publicProducts();
    assert.ok(shop.every((p) => p.rating === 0 && p.reviewCount === 0));
    await admin.post("/api/admin/import", { samples: true, overwrite: true }); // back to the sample ratings for the rest
  });
});

describe("adding, editing and removing products", () => {
  let created;

  test("a valid product is saved and appears in the shop straight away", async () => {
    const res = await admin.post("/api/admin/products", productForm());
    assert.equal(res.status, 201);
    created = res.json.product;
    assert.match(created.id, /^p-/);
    assert.equal(created.slug, "test-wooden-train");
    assert.match(created.sku, /^TT-\d+$/);
    assert.equal(created.rating, 0);
    assert.equal(created.reviews, 0);
    assert.equal(created.published, true);

    const shop = await publicProducts();
    const mine = shop.find((p) => p.id === created.id);
    assert.ok(mine, "visible in the shop immediately (no waiting for a cache)");
    assert.equal(mine.price, 4500);
    assert.equal(mine.isNew, true);
    assert.equal(mine.reviewCount, 0);
    assert.equal(mine.stock, 12);
    assert.equal(mine.media.kind, "art", "no photo yet, so it uses an illustration");
  });

  test("two products with the same name get different page addresses", async () => {
    const second = await admin.post("/api/admin/products", productForm());
    assert.equal(second.status, 201);
    assert.equal(second.json.product.slug, "test-wooden-train-2");
    await admin.del(`/api/admin/products/${second.json.product.id}`);
  });

  test("bad forms are refused with a message for each problem", async () => {
    const res = await admin.post("/api/admin/products", productForm({ name: "x", price: 0, cats: [], desc: "short", age: [8, 3], sale: 9999 }));
    assert.equal(res.status, 422);
    for (const f of ["name", "price", "cats", "desc", "age"]) assert.ok(res.json.error.fields[f], `${f} has a message`);
    const sale = await admin.post("/api/admin/products", productForm({ sale: 4500 }));
    assert.equal(sale.status, 422);
    assert.ok(sale.json.error.fields.sale);
  });

  test("pictures can only come from this site or this project's storage", async () => {
    const evil = await admin.post("/api/admin/products", productForm({ photo: { src: "https://evil.example/pic.jpg", focus: { x: 50, y: 50, zoom: 1.2 } } }));
    assert.equal(evil.status, 422);
    const traversal = await admin.post("/api/admin/products", productForm({ photo: { src: "/images/../secret.jpg", focus: { x: 50, y: 50, zoom: 1.2 } } }));
    assert.equal(traversal.status, 422);
    const own = await admin.post("/api/admin/products", productForm({ name: "Photo Toy", photo: { src: "/images/rainbow-stacker.jpg", focus: { x: 50, y: 55, zoom: 1.3 } } }));
    assert.equal(own.status, 201);
    assert.equal((await publicProducts()).find((p) => p.id === own.json.product.id).media.kind, "photo");
    await admin.del(`/api/admin/products/${own.json.product.id}`);
  });

  test("editing changes the price and keeps the page address", async () => {
    const res = await admin.put(`/api/admin/products/${created.id}`, productForm({ name: "Test Wooden Train Deluxe", price: 5200, sale: 4800, stock: 7 }));
    assert.equal(res.status, 200);
    assert.equal(res.json.product.slug, "test-wooden-train", "the address does not change");
    const mine = (await publicProducts()).find((p) => p.id === created.id);
    assert.equal(mine.name, "Test Wooden Train Deluxe");
    assert.equal(mine.price, 5200);
    assert.equal(mine.salePrice, 4800);
    assert.equal(mine.stock, 7);
  });

  test("quick changes: stock, hiding and showing", async () => {
    let res = await admin.patch(`/api/admin/products/${created.id}`, { stock: 0 });
    assert.equal(res.status, 200);
    assert.equal((await publicProducts()).find((p) => p.id === created.id).stock, 0);

    res = await admin.patch(`/api/admin/products/${created.id}`, { published: false });
    assert.equal(res.json.product.published, false);
    assert.equal((await publicProducts()).some((p) => p.id === created.id), false, "hidden products leave the shop");
    assert.ok((await admin.get("/api/admin/products")).json.products.some((p) => p.id === created.id), "but stay in the admin");

    res = await admin.patch(`/api/admin/products/${created.id}`, { published: true });
    assert.equal((await publicProducts()).some((p) => p.id === created.id), true);

    assert.equal((await admin.patch(`/api/admin/products/${created.id}`, { sale: 999999 })).status, 422, "a sale price must be below the price");
    assert.equal((await admin.patch(`/api/admin/products/${created.id}`, {})).status, 422);
    assert.equal((await admin.patch("/api/admin/products/does-not-exist", { stock: 1 })).status, 404);
  });

  test("the six made-up story toys are never shown, and the owner can hide or delete them", async () => {
    for (const id of ["rainbow-stacker", "sensory-cube", "wooden-rocket", "solar-puzzle", "circuit-lab", "coding-bot"]) {
      assert.equal((await publicProducts()).some((p) => p.id === id), false, `${id} is not in the shop`);
    }
    const stored = (await readDoc("products/rainbow-stacker"));
    assert.equal((await new Browser().get(`/product/${stored.slug}`)).status, 404, "its page is gone");
    assert.equal((await admin.patch("/api/admin/products/rainbow-stacker", { published: false })).status, 200);
    assert.equal((await admin.del("/api/admin/products/rainbow-stacker")).status, 200);
    assert.equal(await readDoc("products/rainbow-stacker"), null);
  });

  test("deleting removes the product", async () => {
    assert.equal((await admin.del(`/api/admin/products/${created.id}`)).status, 200);
    assert.equal((await publicProducts()).some((p) => p.id === created.id), false);
    assert.equal(await readDoc(`products/${created.id}`), null);
    assert.equal((await admin.del(`/api/admin/products/${created.id}`)).status, 404);
  });

  test("changes from another website are refused", async () => {
    const res = await admin.post("/api/admin/products", productForm(), { "sec-fetch-site": "cross-site", origin: "https://evil.example" });
    assert.equal(res.status, 403);
  });
});

describe("store settings", () => {
  test("can be read and changed, and bad values are refused", async () => {
    const before = await admin.get("/api/admin/settings");
    assert.equal("bank" in before.json.settings, false, "the shop takes cash on delivery only, so its settings hold no bank account");

    const res = await admin.put("/api/admin/settings", {
      email: "orders@toytale.pk",
      whatsappNumber: "923001234567",
      freeShippingThreshold: 6000,
      // an old admin page that still sends a bank account: it is ignored, not stored
      bank: { bankName: "Meezan Bank", accountTitle: "ToyTale Pvt Ltd", accountNumber: "0123-4567890", iban: "PK36MEZN0001230123456789" },
      hiddenCategories: ["board-games"],
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.settings.email, "orders@toytale.pk");
    assert.equal(res.json.settings.delivery.find((d) => d.id === "standard").freeOver, 6000, "the standard delivery limit follows the free-delivery limit");
    assert.equal(res.json.settings.delivery.length, 2, "untouched settings are kept");

    const stored = await readDoc("settings/store");
    assert.equal(stored.email, "orders@toytale.pk");
    assert.equal("bank" in stored, false, "no bank account is kept");
    assert.deepEqual(stored.hiddenCategories, ["board-games"]);

    assert.equal((await admin.put("/api/admin/settings", { email: "not an email" })).status, 422);
    assert.equal((await admin.put("/api/admin/settings", { whatsappNumber: "0300-123" })).status, 422);
    assert.equal((await admin.put("/api/admin/settings", {})).status, 422);
  });
});

describe("what the settings change across the shop", () => {
  const page = (path) => new Browser().get(path);

  test("contact details, delivery prices and the return window show up on the pages", async () => {
    await admin.put("/api/admin/settings", {
      email: "orders@toytale.pk",
      returnWindowDays: 14,
      freeShippingThreshold: 7500,
      hiddenCategories: [],
    });
    const contact = await page("/contact");
    assert.match(contact.text, /orders@toytale\.pk/);
    assert.doesNotMatch(contact.text, /Mon – Sat|10am/, "no opening hours are shown");
    const returns = await page("/returns");
    assert.match(returns.text, /14-day returns/);
    const shipping = await page("/shipping");
    assert.match(shipping.text, /Rs\s?7,500/);
    const faq = await page("/faq");
    assert.match(faq.text, /Rs\s?7,500/);
    assert.match(faq.text, /14 days of delivery/);
  });

  test("a free-delivery limit of 0 switches the offer off", async () => {
    const res = await admin.put("/api/admin/settings", { freeShippingThreshold: 0 });
    assert.equal(res.status, 200);
    assert.equal(res.json.settings.delivery.find((d) => d.id === "standard").freeOver, undefined);
    const home = await page("/");
    assert.doesNotMatch(home.text, /Free delivery over/);
    await admin.put("/api/admin/settings", { freeShippingThreshold: 5000 });
    assert.match((await page("/")).text, /Free delivery over[^<]*5,000/);
  });

  test("a category that is switched off disappears completely, and comes back when switched on", async () => {
    assert.equal((await page("/category/board-games")).status, 200);
    await admin.put("/api/admin/settings", { hiddenCategories: ["board-games"] });
    assert.equal((await page("/category/board-games")).status, 404);
    const sitemap = await page("/sitemap.xml");
    assert.doesNotMatch(sitemap.text, /\/category\/board-games/);
    assert.match(sitemap.text, /\/category\/wooden-toys/);
    await admin.put("/api/admin/settings", { hiddenCategories: [] });
    assert.equal((await page("/category/board-games")).status, 200);
  });

  test("the shipping page offers cash on delivery and nothing else", async () => {
    const text = (await page("/shipping")).text;
    assert.match(text, /Cash on delivery(<!-- -->)?:(<\/strong>)?/);
    assert.doesNotMatch(text, /Bank transfer/i);
  });
});

describe("product pictures", () => {
  test("only the admin can upload, and only real pictures are accepted", async () => {
    assert.equal((await new Browser().upload("/api/admin/upload", TINY_PNG)).status, 401);
    const { browser: customer } = await signedUpBrowser();
    assert.equal((await customer.upload("/api/admin/upload", TINY_PNG)).status, 403);

    const notAPicture = await admin.upload("/api/admin/upload", Buffer.from("<script>alert(1)</script>"), { name: "x.png", type: "image/png" });
    assert.equal(notAPicture.status, 415, "a file that only claims to be a PNG is refused");
    const wrongType = await admin.upload("/api/admin/upload", TINY_PNG, { name: "x.pdf", type: "application/pdf" });
    assert.equal(wrongType.status, 415);
    const huge = Buffer.concat([TINY_PNG, Buffer.alloc(4.5 * 1024 * 1024)]);
    assert.equal((await admin.upload("/api/admin/upload", huge)).status, 413);
    assert.equal((await admin.upload("/api/admin/upload", Buffer.alloc(0))).status, 422);
  });

  test("an uploaded picture can be used on a product and is served to shoppers", async () => {
    const up = await admin.upload("/api/admin/upload", TINY_PNG);
    assert.equal(up.status, 201, up.text);
    const url = up.json.url;
    assert.match(url, /\/v0\/b\/[^/]+\/o\/products%2F[a-z0-9-]+\.png\?alt=media&token=/);
    const fetched = await fetch(url);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.headers.get("content-type"), "image/png");

    const made = await admin.post("/api/admin/products", productForm({ name: "Test Picture Block", photo: { src: url, focus: { x: 50, y: 50, zoom: 1.2 } } }));
    assert.equal(made.status, 201, made.text);
    const shown = (await publicProducts()).find((p) => p.id === made.json.product.id);
    assert.equal(shown.media.kind, "photo");
    assert.equal(shown.media.src, url);
  });

  test("pictures from anywhere else on the internet are refused", async () => {
    const res = await admin.post("/api/admin/products", productForm({ name: "Test Hotlinked", photo: { src: "https://evil.example/pic.png", focus: { x: 50, y: 50, zoom: 1.2 } } }));
    assert.equal(res.status, 422);
    const script = await admin.post("/api/admin/products", productForm({ name: "Test Scripty", photo: { src: "javascript:alert(1)", focus: { x: 50, y: 50, zoom: 1.2 } } }));
    assert.equal(script.status, 422);
  });
});

describe("saving a product", () => {
  test("an ordinary save keeps its popularity ranking", async () => {
    const before = (await admin.get("/api/admin/products")).json.products.find((p) => p.id === "sensory-cube");
    const form = productForm({ name: before.name, tag: before.tag, brand: before.brand, cats: before.cats, age: before.age, price: before.price, sale: before.sale ?? null, stock: before.stock, skills: before.skills, purposes: before.purposes, desc: before.desc, box: before.box, mat: before.mat, bestseller: before.pop >= 85, published: true });
    const res = await admin.put("/api/admin/products/sensory-cube", form);
    assert.equal(res.status, 200, res.text);
    assert.equal(res.json.product.pop, before.pop);
    const flipped = await admin.put("/api/admin/products/sensory-cube", { ...form, bestseller: !(before.pop >= 85) });
    assert.notEqual(flipped.json.product.pop, before.pop, "switching the bestseller badge does change it");
    await admin.put("/api/admin/products/sensory-cube", form);
  });

  test("the product list says whether photo upload is set up", async () => {
    const list = await admin.get("/api/admin/products");
    assert.equal(list.json.storage, true);
  });
});

describe("the home page only advertises offers that work", () => {
  const home = async () => (await new Browser().get("/")).text.replace(/<!--.*?-->/g, "");

  test("the offer cards follow the coupons the owner has", async () => {
    let html = await home();
    assert.match(html, /WELCOME10/);
    assert.match(html, /STEM15/);
    assert.doesNotMatch(html, /first order/, "no promise the code can't keep: WELCOME10 is not limited to a first order");

    await admin.patch("/api/admin/coupons/WELCOME10", { active: false });
    html = await home();
    assert.doesNotMatch(html, /WELCOME10/, "a switched-off code is no longer advertised");
    assert.match(html, /STEM15/);

    await admin.patch("/api/admin/coupons/STEM15", { value: 20 });
    assert.match(await home(), /20% off STEM Toys &amp; Science Kits/, "the card shows the owner's current numbers");

    await admin.patch("/api/admin/coupons/WELCOME10", { active: true });
    await admin.patch("/api/admin/coupons/STEM15", { value: 15 });
    html = await home();
    assert.match(html, /WELCOME10/);
    assert.match(html, /15% off STEM Toys &amp; Science Kits/);
  });
});

describe("the sample-policy notice", () => {
  test("stays on the policy pages until the owner confirms they are reviewed", async () => {
    for (const path of ["/shipping", "/returns", "/privacy", "/terms"]) {
      assert.match((await new Browser().get(path)).text, /Sample policy\./, path);
    }
    assert.equal((await admin.put("/api/admin/settings", { policiesReviewed: true })).status, 200);
    for (const path of ["/shipping", "/returns", "/privacy", "/terms"]) {
      assert.doesNotMatch((await new Browser().get(path)).text, /Sample policy\./, path);
    }
    await admin.put("/api/admin/settings", { policiesReviewed: false });
    assert.match((await new Browser().get("/terms")).text, /Sample policy\./);
  });
});
