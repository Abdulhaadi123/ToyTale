import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { Browser, adminBrowser, clearAuth, clearFirestore, orderBody, readDoc, signedUpBrowser } from "./helpers.mjs";

let admin;
const guest = () => new Browser();
const stockOf = async (id) => (await readDoc(`products/${id}`)).stock;
const shopStock = async (id) => (await guest().get("/api/catalog")).json.products.find((p) => p.id === id)?.stock;

// a tiny web server that plays the part of the shop owner's order webhook (Slack, Zapier, ...)
const hooks = [];
const sink = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    try {
      hooks.push(JSON.parse(body));
    } catch {
      /* not JSON */
    }
    res.end("ok");
  });
});

before(async () => {
  await new Promise((resolve) => sink.listen(3398, "127.0.0.1", resolve));
  await clearAuth();
  await clearFirestore();
  admin = await adminBrowser();
  assert.equal((await admin.post("/api/admin/import", { samples: true })).status, 200);
  // a real bank account, so bank transfer is on offer
  await admin.put("/api/admin/settings", { bank: { bankName: "Meezan Bank", accountTitle: "ToyTale Pvt Ltd", accountNumber: "0123-4567890", iban: "PK36MEZN0001230123456789" } });
});
after(async () => {
  sink.close();
  await clearAuth();
  await clearFirestore();
});

describe("placing an order", () => {
  test("a guest can order, and the server sets every price", async () => {
    const before = await stockOf("cloud-rattle-set");
    const res = await guest().post("/api/orders", orderBody());
    assert.equal(res.status, 201, res.text);
    const o = res.json.order;
    assert.equal(o.number, "TT-100241", "the first online order gets the first number");
    assert.equal(o.status, "pending");
    assert.equal(o.paymentStatus, "unpaid");
    assert.equal(o.source, "storefront");
    const price = (await guest().get("/api/catalog")).json.products.find((p) => p.id === "cloud-rattle-set");
    const unit = price.salePrice ?? price.price;
    assert.equal(o.items[0].unitPrice, unit);
    assert.equal(o.subtotal, unit);
    assert.equal(o.shippingFee, unit >= 5000 ? 0 : 250);
    assert.equal(o.total, o.subtotal + o.shippingFee);
    assert.equal(o.delivery.label, "Standard delivery");
    assert.equal(o.uid, undefined, "the server's own bookkeeping never reaches the browser");
    assert.equal(o.emailKey, undefined);
    assert.equal(await stockOf("cloud-rattle-set"), before - 1, "the stock came off the shelf");
    assert.equal(await shopStock("cloud-rattle-set"), before - 1, "and the shop shows the new number straight away");
    const second = await guest().post("/api/orders", orderBody());
    assert.equal(second.json.order.number, "TT-100242", "order numbers count up");
  });

  test("the shop owner is told about each new order, once", async () => {
    const requestId = randomUUID();
    const body = orderBody({ requestId, customer: { name: "Webhook Buyer", email: "hook@example.com", phone: "0311 2223344" } });
    const one = await guest().post("/api/orders", body);
    assert.equal(one.status, 201, one.text);
    await guest().post("/api/orders", body); // the same checkout sent again
    const mine = () => hooks.filter((h) => h.order?.customer?.name === "Webhook Buyer");
    for (let i = 0; i < 40 && mine().length < 1; i++) await new Promise((r) => setTimeout(r, 150));
    await new Promise((r) => setTimeout(r, 600));
    assert.equal(mine().length, 1, "one message, even though the checkout was sent twice");
    const message = mine()[0];
    assert.equal(message.event, "order.placed");
    assert.equal(message.order.number, one.json.order.number);
    assert.equal(message.order.customer.name, "Webhook Buyer");
    assert.equal(message.order.total, one.json.order.total);
    assert.match(message.text, new RegExp(one.json.order.number));
    assert.match(message.text, /Cash on delivery/);
    assert.match(message.adminUrl, new RegExp(`/admin/orders/${one.json.order.id}$`));
  });

  test("a price sent from the browser is ignored, and a total that has changed is refused", async () => {
    const forged = await guest().post("/api/orders", orderBody({ lines: [{ productId: "cloud-rattle-set", quantity: 1, unitPrice: 1 }], total: 1 }));
    assert.equal(forged.status, 201);
    assert.ok(forged.json.order.total > 100, "the real price was charged");

    const stale = await guest().post("/api/orders", orderBody({ expectedTotal: forged.json.order.total - 100 }));
    assert.equal(stale.status, 409);
    assert.equal(stale.json.error.code, "price-changed");
    const exact = await guest().post("/api/orders", orderBody({ expectedTotal: forged.json.order.total }));
    assert.equal(exact.status, 201);
  });

  test("the same checkout sent twice places one order", async () => {
    const before = await stockOf("coding-bot");
    const requestId = randomUUID();
    const body = orderBody({ requestId, lines: [{ productId: "coding-bot", quantity: 1 }] });
    const one = await guest().post("/api/orders", body);
    const two = await guest().post("/api/orders", body);
    assert.equal(one.status, 201);
    assert.equal(two.status, 201);
    assert.equal(two.json.order.number, one.json.order.number);
    assert.equal(await stockOf("coding-bot"), before - 1, "stock was taken once");
  });

  test("stock is protected: no overselling, even when two people order the last one at once", async () => {
    await admin.patch("/api/admin/products/circuit-lab", { stock: 1 });
    const results = await Promise.all([guest().post("/api/orders", orderBody({ lines: [{ productId: "circuit-lab", quantity: 1 }] })), guest().post("/api/orders", orderBody({ lines: [{ productId: "circuit-lab", quantity: 1 }] }))]);
    const statuses = results.map((r) => r.status).sort();
    assert.deepEqual(statuses, [201, 409], "exactly one of the two gets it");
    assert.equal(await stockOf("circuit-lab"), 0);
    const late = await guest().post("/api/orders", orderBody({ lines: [{ productId: "circuit-lab", quantity: 1 }] }));
    assert.equal(late.status, 409);
    assert.match(late.json.error.message, /sold out/);

    await admin.patch("/api/admin/products/solar-puzzle", { stock: 2 });
    const tooMany = await guest().post("/api/orders", orderBody({ lines: [{ productId: "solar-puzzle", quantity: 3 }] }));
    assert.equal(tooMany.status, 409);
    assert.match(tooMany.json.error.message, /only has 2 left/);
    assert.equal(await stockOf("solar-puzzle"), 2, "a refused order takes nothing");
  });

  test("hidden and unknown products cannot be ordered", async () => {
    assert.equal((await admin.patch("/api/admin/products/cloud-rattle-set", { published: false })).status, 200);
    const hidden = await guest().post("/api/orders", orderBody({ lines: [{ productId: "cloud-rattle-set", quantity: 1 }] }));
    assert.equal(hidden.status, 409, "a hidden product can't be bought, even if someone knows its id");
    await admin.patch("/api/admin/products/cloud-rattle-set", { published: true });
    assert.equal((await guest().post("/api/orders", orderBody({ lines: [{ productId: "no-such-toy", quantity: 1 }] }))).status, 409);
  });

  test("options: a choice is required, its own price and stock are used", async () => {
    const product = (await admin.get("/api/admin/products")).json.products.find((p) => p.id === "soft-stack-rings");
    assert.ok(product.variants);
    const noChoice = await guest().post("/api/orders", orderBody({ lines: [{ productId: "soft-stack-rings", quantity: 1 }] }));
    assert.equal(noChoice.status, 422);
    const bad = await guest().post("/api/orders", orderBody({ lines: [{ productId: "soft-stack-rings", variantId: "nope", quantity: 1 }] }));
    assert.equal(bad.status, 409);

    // give one option its own small stock
    const options = product.variants.options.map((o) => (o.id === "ocean" ? { ...o, stock: 3 } : o));
    const put = await admin.put("/api/admin/products/soft-stack-rings", {
      name: product.name, tag: product.tag, brand: product.brand, cats: product.cats, age: product.age, price: product.price, sale: product.sale ?? null, stock: product.stock,
      skills: product.skills, purposes: product.purposes, desc: product.desc, box: product.box, mat: product.mat, published: true, bestseller: product.pop >= 85, trending: false,
      variants: { id: product.variants.id, label: product.variants.label, options },
    });
    assert.equal(put.status, 200, put.text);
    const before = await stockOf("soft-stack-rings");
    const ok = await guest().post("/api/orders", orderBody({ lines: [{ productId: "soft-stack-rings", variantId: "ocean", quantity: 2 }] }));
    assert.equal(ok.status, 201, ok.text);
    assert.equal(ok.json.order.items[0].variantId, "ocean");
    assert.match(ok.json.order.items[0].variantLabel, /Ocean/);
    const after = await readDoc("products/soft-stack-rings");
    assert.equal(after.stock, before - 2);
    assert.equal(after.variants.options.find((o) => o.id === "ocean").stock, 1, "the option's own stock went down too");
    const over = await guest().post("/api/orders", orderBody({ lines: [{ productId: "soft-stack-rings", variantId: "ocean", quantity: 2 }] }));
    assert.equal(over.status, 409);
    assert.match(over.json.error.message, /only has 1 left/);
  });

  test("details are checked", async () => {
    const bad = await guest().post("/api/orders", orderBody({ customer: { name: "A", email: "nope", phone: "123" }, shipping: { fullName: "B", phone: "1", line1: "x", city: "L", province: "Mars" } }));
    assert.equal(bad.status, 422);
    assert.ok(bad.json.error.fields["customer.email"]);
    assert.ok(bad.json.error.fields["shipping.phone"]);
    assert.ok(bad.json.error.fields["shipping.province"]);
    assert.equal((await guest().post("/api/orders", orderBody({ lines: [] }))).status, 422);
    assert.equal((await guest().post("/api/orders", orderBody({ lines: [{ productId: "cloud-rattle-set", quantity: 11 }] }))).status, 422);
    assert.equal((await guest().post("/api/orders", orderBody({ billingSameAsShipping: false }))).status, 422, "a different billing address must be given");
    assert.equal((await guest().post("/api/orders", orderBody({ paymentMethod: "bitcoin" }))).status, 422);
  });

  test("orders from another website are refused", async () => {
    const res = await guest().post("/api/orders", orderBody(), { "sec-fetch-site": "cross-site", origin: "https://evil.example" });
    assert.equal(res.status, 403);
  });
});

describe("delivery and payment", () => {
  test("free delivery from the limit, express only in the listed cities", async () => {
    const big = await guest().post("/api/orders", orderBody({ lines: [{ productId: "marble-run", quantity: 1 }, { productId: "cloud-rattle-set", quantity: 2 }] }));
    assert.equal(big.status, 201, big.text);
    if (big.json.order.subtotal >= 5000) assert.equal(big.json.order.shippingFee, 0);

    const express = await guest().post("/api/orders", orderBody({ delivery: "express", shipping: { ...orderBody().shipping, city: "karachi", province: "Sindh" } }));
    assert.equal(express.status, 201, express.text);
    assert.equal(express.json.order.delivery.id, "express");
    assert.equal(express.json.order.shippingFee, 450, "express costs the express fee, and city names ignore letter case");

    const remote = await guest().post("/api/orders", orderBody({ delivery: "express", shipping: { ...orderBody().shipping, city: "Gwadar", province: "Balochistan" } }));
    assert.equal(remote.status, 422);
    assert.equal(remote.json.error.code, "express-unavailable");
  });

  test("bank transfer waits for the transfer, and is off while the bank details are samples", async () => {
    const bank = await guest().post("/api/orders", orderBody({ paymentMethod: "bank-transfer" }));
    assert.equal(bank.status, 201, bank.text);
    assert.equal(bank.json.order.paymentStatus, "awaiting-transfer");

    await admin.put("/api/admin/settings", { bank: { bankName: "Your bank name", accountTitle: "ToyTale (sample)", accountNumber: "0000-0000000-00", iban: "PK00 XXXX 0000 0000 0000 0000" } });
    const off = await guest().post("/api/orders", orderBody({ paymentMethod: "bank-transfer" }));
    assert.equal(off.status, 422);
    assert.equal(off.json.error.code, "payment-unavailable");
    await admin.put("/api/admin/settings", { bank: { bankName: "Meezan Bank", accountTitle: "ToyTale Pvt Ltd", accountNumber: "0123-4567890", iban: "PK36MEZN0001230123456789" } });
  });

  test("a delivery fee changed in the settings is what the next order pays", async () => {
    await admin.put("/api/admin/settings", { delivery: [{ id: "standard", label: "Standard delivery", eta: "2–4 working days", fee: 300, note: "Across Pakistan" }, { id: "express", label: "Express delivery", eta: "1–2 working days", fee: 450 }], freeShippingThreshold: 50000 });
    const res = await guest().post("/api/orders", orderBody());
    assert.equal(res.json.order.shippingFee, 300);
    assert.equal(res.json.order.delivery.eta, "2–4 working days");
    await admin.put("/api/admin/settings", { delivery: [{ id: "standard", label: "Standard delivery", eta: "3–5 working days", fee: 250, note: "Across Pakistan" }, { id: "express", label: "Express delivery", eta: "1–2 working days", fee: 450 }], freeShippingThreshold: 5000 });
  });
});

describe("coupons", () => {
  const cart = [{ productId: "marble-run", quantity: 1 }, { productId: "cloud-rattle-set", quantity: 1 }];

  test("a valid coupon takes money off, and its rules are enforced", async () => {
    const res = await guest().post("/api/orders", orderBody({ lines: cart, couponCode: " welcome10 " }));
    assert.equal(res.status, 201, res.text);
    const o = res.json.order;
    assert.equal(o.couponCode, "WELCOME10");
    assert.equal(o.discount, Math.min(2000, Math.round(o.subtotal * 0.1)));
    assert.equal(o.total, o.subtotal - o.discount + o.shippingFee);
    assert.equal((await readDoc("coupons/WELCOME10")).usageCount, 1);

    const unknown = await guest().post("/api/orders", orderBody({ couponCode: "NOPE123" }));
    assert.equal(unknown.status, 422);
    assert.equal(unknown.json.error.code, "coupon-invalid");
    const small = await guest().post("/api/orders", orderBody({ couponCode: "SAVE500" }));
    assert.equal(small.status, 422);
    assert.match(small.json.error.message, /more to use SAVE500/);
  });

  test("shoppers can check a code, and see its rules but never its usage", async () => {
    const ok = await guest().get("/api/coupons/WELCOME10");
    assert.equal(ok.status, 200);
    assert.equal(ok.json.coupon.code, "WELCOME10");
    assert.equal(ok.json.coupon.usageCount, undefined);
    assert.equal(ok.json.coupon.createdAt, undefined);
    assert.equal((await guest().get("/api/coupons/does-not-exist")).status, 404);
  });

  test("the shop owner creates, limits, ends and deletes coupons", async () => {
    const made = await admin.post("/api/admin/coupons", { code: "one-time", label: "Rs 300 off, once", type: "fixed", value: 300, minSubtotal: 1000, usageLimit: 1, active: true });
    assert.equal(made.status, 201, made.text);
    assert.equal(made.json.coupon.code, "ONE-TIME");
    assert.equal((await admin.post("/api/admin/coupons", { code: "ONE-TIME", label: "again", type: "fixed", value: 1, minSubtotal: 0, active: true })).status, 409, "codes are unique");
    assert.equal((await admin.post("/api/admin/coupons", { code: "BAD", label: "ok then", type: "percent", value: 150, minSubtotal: 0, active: true })).status, 422, "a percentage is at most 100");

    const first = await guest().post("/api/orders", orderBody({ lines: cart, couponCode: "ONE-TIME" }));
    assert.equal(first.status, 201, first.text);
    assert.equal(first.json.order.discount, 300);
    const second = await guest().post("/api/orders", orderBody({ lines: cart, couponCode: "one-time" }));
    assert.equal(second.status, 422);
    assert.match(second.json.error.message, /used up/);
    assert.equal((await guest().get("/api/coupons/ONE-TIME")).status, 410);

    // cancelling the order gives the use back
    await guest().post(`/api/orders/${first.json.order.id}/cancel`, { contact: "guest@example.com" });
    assert.equal((await readDoc("coupons/ONE-TIME")).usageCount, 0);
    assert.equal((await guest().post("/api/orders", orderBody({ lines: cart, couponCode: "ONE-TIME" }))).status, 201);

    const ended = await admin.patch("/api/admin/coupons/ONE-TIME", { active: false });
    assert.equal(ended.json.coupon.active, false);
    assert.equal((await guest().post("/api/orders", orderBody({ lines: cart, couponCode: "ONE-TIME" }))).status, 422);

    const expired = await admin.post("/api/admin/coupons", { code: "OLD", label: "Ended last year", type: "percent", value: 10, minSubtotal: 0, expiresAt: "2020-01-01", active: true });
    assert.equal(expired.status, 201);
    assert.equal((await guest().get("/api/coupons/OLD")).status, 410);

    const list = await admin.get("/api/admin/coupons");
    assert.ok(list.json.coupons.some((c) => c.code === "ONE-TIME" && c.usageCount === 1));
    assert.equal((await admin.del("/api/admin/coupons/OLD")).status, 200);
    assert.equal(await readDoc("coupons/OLD"), null);
    assert.equal((await admin.del("/api/admin/coupons/OLD")).status, 404);
  });

  test("coupons for chosen categories only count those toys", async () => {
    const res = await guest().post("/api/orders", orderBody({ lines: [{ productId: "cloud-rattle-set", quantity: 1 }], couponCode: "STEM15" }));
    // the sensory cube is not a STEM toy, so the code has nothing to apply to
    assert.equal(res.status, 422);
    assert.match(res.json.error.message, /only applies to selected categories/);
  });
});

describe("finding, tracking and cancelling an order", () => {
  let placed;
  before(async () => {
    const b = guest();
    placed = (await b.post("/api/orders", orderBody({ customer: { name: "Sara Khan", email: "Sara.Khan@Example.com", phone: "0312 3456789" }, lines: [{ productId: "cloud-rattle-set", quantity: 2 }] }))).json.order;
  });

  test("an order is found by its number with the email or the mobile number", async () => {
    for (const contact of ["sara.khan@example.com", " SARA.KHAN@example.com ", "0312 3456789", "+92 312 3456789", "03123456789"]) {
      const res = await guest().post("/api/orders/track", { number: placed.number, contact });
      assert.equal(res.json.order?.number, placed.number, contact);
    }
    assert.equal((await guest().post("/api/orders/track", { number: placed.number.replace("TT-", ""), contact: "03123456789" })).json.order?.number, placed.number, "the TT- prefix is optional");
    assert.equal((await guest().post("/api/orders/track", { number: placed.number, contact: "someone@else.com" })).json.order, null);
    assert.equal((await guest().post("/api/orders/track", { number: placed.number, contact: "0300 0000000" })).json.order, null);
    assert.equal((await guest().post("/api/orders/track", { number: "TT-999999", contact: "03123456789" })).json.order, null);
    assert.equal((await guest().post("/api/orders/track", { number: placed.number, contact: "12" })).status, 422);
  });

  test("tracking is limited, so numbers can't be guessed in bulk", async () => {
    const b = guest();
    const codes = [];
    for (let i = 0; i < 17; i++) codes.push((await b.post("/api/orders/track", { number: `TT-1000${10 + i}`, contact: "nobody@example.com" })).status);
    assert.ok(codes.includes(429), "the guard kicked in");
  });

  test("a guest can cancel with their contact details, and the stock comes back once", async () => {
    const before = await stockOf("cloud-rattle-set");
    const wrong = await guest().post(`/api/orders/${placed.id}/cancel`, { contact: "someone@else.com" });
    assert.equal(wrong.status, 404);
    assert.equal((await guest().post(`/api/orders/${placed.id}/cancel`, {})).status, 404);

    const res = await guest().post(`/api/orders/${placed.id}/cancel`, { contact: "sara.khan@example.com" });
    assert.equal(res.status, 200, res.text);
    assert.equal(res.json.order.status, "cancelled");
    assert.equal(res.json.order.timeline.at(-1).status, "cancelled");
    assert.equal(await stockOf("cloud-rattle-set"), before + 2);
    assert.equal(await shopStock("cloud-rattle-set"), before + 2);

    const again = await guest().post(`/api/orders/${placed.id}/cancel`, { contact: "sara.khan@example.com" });
    assert.equal(again.status, 200);
    assert.equal(await stockOf("cloud-rattle-set"), before + 2, "cancelling twice does not add the stock twice");
  });

  test("an order that has been packed can no longer be cancelled online", async () => {
    const o = (await guest().post("/api/orders", orderBody())).json.order;
    assert.equal((await admin.patch(`/api/admin/orders/${o.id}`, { status: "packed" })).status, 200);
    const res = await guest().post(`/api/orders/${o.id}/cancel`, { contact: "guest@example.com" });
    assert.equal(res.status, 409);
    assert.equal(res.json.error.code, "not-cancellable");
  });

  test("cancelling puts an option's own stock back too", async () => {
    const before = (await readDoc("products/soft-stack-rings")).variants.options.find((o) => o.id === "ocean").stock;
    const o = (await guest().post("/api/orders", orderBody({ lines: [{ productId: "soft-stack-rings", variantId: "ocean", quantity: 1 }] }))).json.order;
    assert.equal((await readDoc("products/soft-stack-rings")).variants.options.find((x) => x.id === "ocean").stock, before - 1);
    await guest().post(`/api/orders/${o.id}/cancel`, { contact: "guest@example.com" });
    assert.equal((await readDoc("products/soft-stack-rings")).variants.options.find((x) => x.id === "ocean").stock, before);
  });
});

describe("signed-in customers", () => {
  test("their orders follow their account, and nobody else can read them", async () => {
    const { browser: ann, customer: annData } = await signedUpBrowser();
    const { browser: ben } = await signedUpBrowser();
    const placed = await ann.post("/api/orders", orderBody({ customer: { name: "Ann", email: annData.email, phone: "0300 1234567" } }));
    assert.equal(placed.status, 201, placed.text);
    const id = placed.json.order.id;

    const mine = await ann.get("/api/orders");
    assert.equal(mine.json.orders.length, 1);
    assert.equal(mine.json.orders[0].id, id);
    assert.equal((await ann.get(`/api/orders/${id}`)).json.order.number, placed.json.order.number);

    assert.equal((await ben.get("/api/orders")).json.orders.length, 0);
    assert.equal((await ben.get(`/api/orders/${id}`)).status, 404, "another customer cannot read it");
    assert.equal((await guest().get("/api/orders")).status, 401);
    assert.equal((await guest().get(`/api/orders/${id}`)).status, 401);

    // the owner cancels it without needing to type any contact details
    const cancelled = await ann.post(`/api/orders/${id}/cancel`, {});
    assert.equal(cancelled.status, 200, cancelled.text);
    assert.equal((await ann.get("/api/orders")).json.orders[0].status, "cancelled");
    assert.equal((await ben.post(`/api/orders/${id}/cancel`, {})).status, 404);
  });
});

describe("the shop owner's order screens", () => {
  test("only the admin can use them", async () => {
    const { browser: customer } = await signedUpBrowser();
    assert.equal((await guest().get("/api/admin/orders")).status, 401);
    assert.equal((await customer.get("/api/admin/orders")).status, 403);
    assert.equal((await customer.patch("/api/admin/orders/x", { status: "packed" })).status, 403);
    assert.equal((await customer.get("/api/admin/coupons")).status, 403);
    assert.equal((await customer.post("/api/admin/coupons", { code: "HACK", label: "hack", type: "fixed", value: 1, minSubtotal: 0, active: true })).status, 403);
  });

  test("lists every order and moves one through its steps", async () => {
    const list = await admin.get("/api/admin/orders");
    assert.equal(list.status, 200);
    assert.ok(list.json.orders.length > 10);
    assert.ok(list.json.orders[0].createdAt >= list.json.orders.at(-1).createdAt, "newest first");

    const o = (await guest().post("/api/orders", orderBody({ paymentMethod: "cod" }))).json.order;
    for (const status of ["confirmed", "packed", "shipped", "out-for-delivery", "delivered"]) {
      const res = await admin.patch(`/api/admin/orders/${o.id}`, { status, note: `now ${status}` });
      assert.equal(res.status, 200, res.text);
      assert.equal(res.json.order.status, status);
    }
    const done = (await admin.get(`/api/admin/orders/${o.id}`)).json.order;
    assert.equal(done.timeline.length, 6);
    assert.equal(done.paymentStatus, "paid", "cash on delivery is marked paid once delivered");
    assert.equal(done.timeline.at(-1).note, "now delivered");

    const refunded = await admin.patch(`/api/admin/orders/${o.id}`, { paymentStatus: "refunded" });
    assert.equal(refunded.json.order.paymentStatus, "refunded");
    assert.equal((await admin.patch(`/api/admin/orders/${o.id}`, {})).status, 422);
    assert.equal((await admin.patch(`/api/admin/orders/${o.id}`, { status: "teleported" })).status, 422);
    assert.equal((await admin.patch("/api/admin/orders/missing", { status: "packed" })).status, 404);
  });

  test("cancelling restores stock, and a cancelled order cannot be reopened", async () => {
    const before = await stockOf("coding-bot");
    const o = (await guest().post("/api/orders", orderBody({ lines: [{ productId: "coding-bot", quantity: 3 }] }))).json.order;
    assert.equal(await stockOf("coding-bot"), before - 3);
    const res = await admin.patch(`/api/admin/orders/${o.id}`, { status: "cancelled", note: "Customer called" });
    assert.equal(res.status, 200);
    assert.equal(res.json.order.timeline.at(-1).note, "Customer called");
    assert.equal(await stockOf("coding-bot"), before);
    const reopen = await admin.patch(`/api/admin/orders/${o.id}`, { status: "packed" });
    assert.equal(reopen.status, 409);
    assert.equal(await stockOf("coding-bot"), before, "stock is not touched twice");
  });
});
