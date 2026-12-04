import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Browser, adminBrowser, clearAuth, clearFirestore, productForm, readDoc, signedUpBrowser } from "./helpers.mjs";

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
  test("the shop still shows the starter catalogue and the admin knows nothing is imported", async () => {
    const list = await admin.get("/api/admin/products");
    assert.equal(list.status, 200);
    assert.equal(list.json.imported, false);
    assert.deepEqual(list.json.products, []);
    const shop = await publicProducts();
    assert.equal(shop.length, 97, "the starter catalogue is shown until the shop imports its own");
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
    assert.equal((await publicProducts()).length, 97);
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

  test("the story toys can be edited but never hidden or deleted", async () => {
    assert.equal((await admin.patch("/api/admin/products/rainbow-stacker", { published: false })).status, 409);
    assert.equal((await admin.del("/api/admin/products/rainbow-stacker")).status, 409);
    const price = await admin.patch("/api/admin/products/rainbow-stacker", { price: 9900 });
    assert.equal(price.status, 200);
    assert.equal((await publicProducts()).find((p) => p.id === "rainbow-stacker").price, 9900);
    const full = await admin.put("/api/admin/products/rainbow-stacker", productForm({ published: false }));
    assert.equal(full.status, 409);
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
    assert.equal(before.json.settings.bank.accountTitle, "ToyTale (sample)");

    const res = await admin.put("/api/admin/settings", {
      email: "orders@toytale.pk",
      whatsappNumber: "923001234567",
      freeShippingThreshold: 6000,
      bank: { bankName: "Meezan Bank", accountTitle: "ToyTale Pvt Ltd", accountNumber: "0123-4567890", iban: "PK36MEZN0001230123456789" },
      hiddenCategories: ["board-games"],
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.settings.email, "orders@toytale.pk");
    assert.equal(res.json.settings.delivery.find((d) => d.id === "standard").freeOver, 6000, "the standard delivery limit follows the free-delivery limit");
    assert.equal(res.json.settings.delivery.length, 2, "untouched settings are kept");

    const stored = await readDoc("settings/store");
    assert.equal(stored.bank.bankName, "Meezan Bank");
    assert.deepEqual(stored.hiddenCategories, ["board-games"]);

    assert.equal((await admin.put("/api/admin/settings", { email: "not an email" })).status, 422);
    assert.equal((await admin.put("/api/admin/settings", { whatsappNumber: "0300-123" })).status, 422);
    assert.equal((await admin.put("/api/admin/settings", {})).status, 422);
  });
});
