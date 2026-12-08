import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Cash on delivery is the only way to pay. These tests keep every trace of bank transfer out of the shop: the payment
 * methods, the payment statuses, the settings, the shipped wording and the demo's sample orders.
 */
const src = (...parts) => pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", ...parts)).href;
const { DEFAULT_SETTINGS, mergeSettings } = await import(src("data", "settings.ts"));
const { DEFAULT_STORE, PAYMENT_METHODS } = await import(src("data", "store.ts"));
const { contentTokens, fillFaq } = await import(src("data", "content.ts"));
const { defaultContent } = await import(src("data", "content-defaults.ts"));
const { expandTokens } = await import(src("lib", "richtext.ts"));
const { PAYMENT_STATUSES, initialPaymentStatus, knownPaymentStatus, paymentLabel, paymentMethodLabel, seedOrders } = await import(src("lib", "commerce", "orders.ts"));

/** Every sentence of the shipped policies, FAQ, home page and footer for one shop, with the placeholders filled in. */
const wording = (live) => {
  const tokens = contentTokens(DEFAULT_SETTINGS, live);
  const content = defaultContent(live);
  const policies = Object.values(content.policies).flatMap((p) => [p.intro, ...p.sections.map((s) => s.body)]);
  const faq = fillFaq(content.faq, tokens).flatMap((g) => g.items.flatMap((i) => [i.q, i.a]));
  const home = [content.hero.subtitle, ...content.hero.chips, content.links.footerBlurb];
  return [...policies, ...home].map((t) => expandTokens(t, tokens)).concat(faq).join("\n");
};

describe("cash on delivery is the only payment method", () => {
  test("the shop offers one payment method", () => {
    assert.deepEqual(PAYMENT_METHODS.map((m) => m.id), ["cod"]);
    assert.equal(paymentMethodLabel("cod"), "Cash on delivery");
  });

  test("a payment starts unpaid and there is no transfer step", () => {
    assert.equal(initialPaymentStatus(), "unpaid");
    assert.deepEqual(PAYMENT_STATUSES.map((s) => s.id), ["unpaid", "paid", "refunded"]);
    assert.deepEqual(PAYMENT_STATUSES.map((s) => paymentLabel(s.id)), ["Unpaid", "Paid", "Refunded"]);
  });

  test("the settings hold no bank account, and one saved by an older version is dropped", () => {
    assert.equal("bank" in DEFAULT_SETTINGS, false);
    assert.equal("bank" in DEFAULT_STORE, false);
    const old = { ...DEFAULT_SETTINGS, name: "Old shop", bank: { bankName: "Real Bank", accountTitle: "Toy Shop", accountNumber: "0011223344", iban: "PK36REAL0000001123456702" } };
    const merged = mergeSettings(old);
    assert.equal("bank" in merged, false);
    assert.equal(merged.name, "Old shop", "the rest of the saved settings is kept");
    assert.equal("bank" in old, true, "the object that was passed in is not changed");
  });
});

describe("the shipped wording", () => {
  for (const live of [true, false]) {
    test(`never mentions bank transfer (${live ? "live shop" : "demo"})`, () => {
      assert.doesNotMatch(wording(live), /bank transfer|transfer receipt|awaiting transfer/i);
    });
  }

  test("the payment placeholders name only cash on delivery", () => {
    for (const live of [true, false]) {
      const t = contentTokens(DEFAULT_SETTINGS, live);
      assert.equal(t.paymentNames, "cash on delivery");
      assert.equal(t.paymentNamesOr, "cash on delivery");
      assert.equal(t.paymentList.split("\n").length, 1);
      assert.match(t.paymentList, /^- \*\*Cash on delivery:\*\* /);
      assert.equal("bankTransferHow" in t, false);
      assert.equal("bankRefundNote" in t, false);
    }
  });

  test("the FAQ explains how to pay without a bank-transfer question", () => {
    const faq = fillFaq(defaultContent(true).faq, contentTokens(DEFAULT_SETTINGS, true));
    const questions = faq.flatMap((g) => g.items.map((i) => i.q));
    assert.ok(questions.includes("How can I pay?"));
    assert.ok(!questions.some((q) => /bank/i.test(q)));
    const answer = faq.flatMap((g) => g.items).find((i) => i.q === "How can I pay?").a;
    assert.match(answer, /We accept cash on delivery/);
  });

  test("a FAQ question an owner saved earlier with the removed placeholder is left out, never shown as raw text", () => {
    const tokens = contentTokens(DEFAULT_SETTINGS, true);
    const saved = [{ title: "Paying", items: [{ q: "How does bank transfer work?", a: "{{bankTransferHow}}" }, { q: "How can I pay?", a: "We accept {{paymentNames}}." }] }];
    const shown = fillFaq(saved, tokens);
    assert.deepEqual(shown[0].items, [{ q: "How can I pay?", a: "We accept cash on delivery." }]);
    assert.equal(expandTokens("Refunds.{{bankRefundNote}}", tokens), "Refunds.");
  });

  test("the refund sentence still reads well", () => {
    const refunds = defaultContent(true).policies.returns.sections.find((s) => s.id === "refunds");
    const text = expandTokens(refunds.body, contentTokens(DEFAULT_SETTINGS, true));
    assert.match(text, /Cash on delivery orders are refunded to a bank account you give us\.\n\n/);
    assert.doesNotMatch(text, /\{\{/);
  });
});

describe("the demo's sample orders", () => {
  const products = Array.from({ length: 14 }, (_, i) => ({ id: `toy-${i}`, name: `Toy ${i}`, price: 1500 + i * 250, stock: 25, categories: [] }));
  const orders = seedOrders(products);

  test("are all cash on delivery", () => {
    assert.equal(orders.length, 38);
    assert.ok(orders.every((o) => o.paymentMethod === "cod"));
  });

  test("have a payment status that makes sense for cash on delivery", () => {
    for (const o of orders) {
      assert.ok(["unpaid", "paid"].includes(o.paymentStatus), `${o.number} is ${o.paymentStatus}`);
      if (o.paymentStatus === "paid") assert.equal(o.status, "delivered", `${o.number} was paid before it was delivered`);
      if (o.status === "delivered") assert.equal(o.paymentStatus, "paid", `${o.number} was delivered but not paid`);
      if (o.status === "cancelled") assert.equal(o.paymentStatus, "unpaid", `${o.number} was cancelled but took money`);
    }
  });
});

describe("an order saved before the shop became cash on delivery only", () => {
  test("is read as unpaid when its payment status no longer exists", () => {
    assert.equal(knownPaymentStatus("awaiting-transfer"), "unpaid");
    assert.equal(knownPaymentStatus(""), "unpaid");
    assert.equal(knownPaymentStatus("unpaid"), "unpaid");
    assert.equal(knownPaymentStatus("paid"), "paid");
    assert.equal(knownPaymentStatus("refunded"), "refunded");
  });

  test("keeps a readable name for the method and the status it was saved with", () => {
    assert.equal(paymentMethodLabel("cod"), "Cash on delivery");
    assert.equal(paymentMethodLabel("bank-transfer"), "Bank transfer");
    assert.equal(paymentLabel("awaiting-transfer"), "Awaiting transfer");
  });
});
