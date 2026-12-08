import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * The emails a customer gets about an order. These tests cover what the email says, that nothing a customer typed can
 * break the page or reach a subject line, which status changes send an email, and the exact request sent to Resend
 * (with a pretend fetch: the real delivery is checked on the live shop).
 */
const src = (...parts) => pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", ...parts)).href;
const { buildOrderEmail, emailKindForStatus, escapeHtml } = await import(src("lib", "commerce", "order-email.ts"));
const { mailConfigFrom, sendViaResend, RESEND_URL } = await import(src("lib", "resend.ts"));

const ctx = { shopName: "ToyTale", siteUrl: "https://shop.example/", email: "hello@shop.example", whatsappNumber: "923001234567", returnWindowDays: 7 };
const address = { fullName: "Ayesha Khan", phone: "03001234567", line1: "House 4, Street 9", city: "Lahore", province: "Punjab", postalCode: "54000" };
const order = (over = {}) => ({
  id: "abc123",
  number: "TT-100250",
  createdAt: "2026-12-08T10:00:00.000Z",
  status: "pending",
  paymentMethod: "cod",
  paymentStatus: "unpaid",
  customer: { name: "Ayesha Khan", email: "ayesha@example.com", phone: "03001234567" },
  shipping: address,
  billing: address,
  billingSameAsShipping: true,
  items: [
    { productId: "p1", name: "Coding Bot", unitPrice: 4500, quantity: 2 },
    { productId: "p2", name: "Wooden Train", variantLabel: "Red", unitPrice: 1800, quantity: 1 },
  ],
  subtotal: 10800,
  discount: 0,
  shippingFee: 250,
  total: 11050,
  delivery: { id: "standard", label: "Standard delivery", eta: "3 to 5 days" },
  timeline: [],
  source: "storefront",
  ...over,
});

describe("which status changes send an email", () => {
  test("shipped, out for delivery, delivered and cancelled do", () => {
    for (const s of ["shipped", "out-for-delivery", "delivered", "cancelled"]) assert.equal(emailKindForStatus(s), s);
  });
  test("pending, confirmed and packed do not (the placed email goes out when the order is saved)", () => {
    for (const s of ["pending", "confirmed", "packed"]) assert.equal(emailKindForStatus(s), null);
  });
});

describe("what each email says", () => {
  test("placed: thanks the customer by first name, shows items, totals, cash on delivery and the tracking link", () => {
    const { subject, text, html } = buildOrderEmail("placed", order(), ctx);
    assert.equal(subject, "We got your order TT-100250");
    for (const body of [text, html]) {
      assert.match(body, /Ayesha/);
      assert.match(body, /Coding Bot/);
      assert.match(body, /Wooden Train/);
      assert.match(body, /Red/);
      assert.match(body, /Rs 11,050/);
      assert.match(body, /Rs 250/);
      assert.match(body, /Lahore/);
      assert.match(body, /hello@shop\.example/);
      assert.match(body, /\+923001234567/);
    }
    assert.match(text, /Cash on delivery: please pay Rs 11,050 in cash when it arrives\./);
    assert.match(text, /Wooden Train \(Red\)/);
    assert.match(html, /Pay when it arrives \(cash on delivery\)/);
    assert.match(html, /8 Dec 2026/, "the order date, in Pakistan time");
    assert.match(text, /https:\/\/shop\.example\/track-order\?order=TT-100250/, "one slash between the site and the path");
    assert.match(html, /href="https:\/\/shop\.example\/track-order\?order=TT-100250"/);
  });

  test("every kind has its own subject and never mentions a payment method the shop does not have", () => {
    const subjects = new Set();
    for (const kind of ["placed", "shipped", "out-for-delivery", "delivered", "cancelled"]) {
      const e = buildOrderEmail(kind, order(), ctx);
      assert.ok(e.subject.includes("TT-100250"), kind);
      assert.ok(e.text.length > 100 && e.html.includes("<html"), kind);
      assert.doesNotMatch(e.text + e.html, /bank|card|transfer|easypaisa|jazzcash/i, kind);
      subjects.add(e.subject);
    }
    assert.equal(subjects.size, 5);
  });

  test("out for delivery asks for the exact cash; delivered mentions the return window; shipped gives the arrival estimate", () => {
    assert.match(buildOrderEmail("out-for-delivery", order(), ctx).text, /keep Rs 11,050 in cash ready/);
    assert.match(buildOrderEmail("delivered", order({ status: "delivered", paymentStatus: "paid" }), ctx).text, /within 7 days/);
    assert.match(buildOrderEmail("shipped", order({ status: "shipped" }), ctx).text, /Expected delivery: 3 to 5 days/);
  });

  test("a paid order says paid, and nothing is due once an order is cancelled", () => {
    assert.match(buildOrderEmail("delivered", order({ status: "delivered", paymentStatus: "paid" }), ctx).text, /Paid in cash\./);
    const cancelled = buildOrderEmail("cancelled", order({ status: "cancelled" }), ctx).text;
    assert.match(cancelled, /Nothing is due\./);
    assert.doesNotMatch(cancelled, /please pay/);
    assert.match(buildOrderEmail("cancelled", order({ status: "cancelled", paymentStatus: "paid" }), ctx).text, /refund/);
  });

  test("the progress bar fills up to the step the parcel is at, and a cancelled order has none", () => {
    const filled = (kind, status) => (buildOrderEmail(kind, order({ status }), ctx).html.match(/height:8px;line-height:8px;font-size:0;border-radius:4px;background:(#[0-9a-f]{6})/gi) ?? []).map((m) => m.slice(-7));
    const placed = filled("placed", "pending");
    assert.equal(placed.length, 4);
    assert.deepEqual(placed.map((c) => c === "#bc5039"), [true, false, false, false]);
    assert.deepEqual(filled("shipped", "shipped").map((c) => c === "#bc5039"), [true, true, false, false]);
    assert.deepEqual(filled("out-for-delivery", "out-for-delivery").map((c) => c === "#bc5039"), [true, true, true, false]);
    assert.deepEqual(filled("delivered", "delivered").map((c) => c === "#3f6b57"), [true, true, true, true], "all four, in green");
    assert.equal(filled("cancelled", "cancelled").length, 0);
  });

  test("the button follows the order, shows it after delivery and goes back to the shop after a cancel", () => {
    const track = "https://shop.example/track-order?order=TT-100250".replace(/[.?]/g, "\\$&");
    for (const kind of ["placed", "shipped", "out-for-delivery"]) assert.match(buildOrderEmail(kind, order(), ctx).html, new RegExp(`href="${track}"[^>]*>Follow your order<`), kind);
    assert.match(buildOrderEmail("delivered", order({ status: "delivered" }), ctx).html, new RegExp(`href="${track}"[^>]*>View your order<`));
    const cancelled = buildOrderEmail("cancelled", order({ status: "cancelled" }), ctx);
    assert.match(cancelled.html, /href="https:\/\/shop\.example"[^>]*>Shop again</);
    assert.match(cancelled.text, /Shop again: https:\/\/shop\.example$/m);
  });

  test("each toy gets a coloured tile with its first letter, and the WhatsApp link is added only when there is a number", () => {
    const { html } = buildOrderEmail("placed", order(), ctx);
    assert.match(html, />C<\/div>/);
    assert.match(html, />W<\/div>/);
    assert.match(html, /href="https:\/\/wa\.me\/923001234567"/);
    assert.doesNotMatch(buildOrderEmail("placed", order(), { ...ctx, whatsappNumber: "" }).html, /wa\.me/);
  });

  test("a discount shows with its code and free delivery says Free", () => {
    const { text } = buildOrderEmail("placed", order({ discount: 500, couponCode: "WELCOME", shippingFee: 0, total: 10300 }), ctx);
    assert.match(text, /Discount \(WELCOME\): -Rs 500/);
    assert.match(text, /Standard delivery: Free/);
  });

  test("with no real contact details the footer only says to reply to the email", () => {
    const { text } = buildOrderEmail("placed", order(), { ...ctx, email: "", whatsappNumber: "" });
    assert.match(text, /Questions\? Reply to this email\./);
  });
});

describe("what a customer typed cannot break the email", () => {
  const evil = `<script>alert("x")</script> & 'q'`;
  test("names, address lines and toy names are escaped in the HTML", () => {
    const o = order({
      customer: { name: evil, email: "a@b.co", phone: "03001234567" },
      shipping: { ...address, fullName: evil, line1: evil, line2: evil, city: evil },
      items: [{ productId: "p1", name: evil, variantLabel: evil, unitPrice: 100, quantity: 1 }],
      subtotal: 100,
      total: 350,
    });
    const { html, subject } = buildOrderEmail("placed", o, ctx);
    assert.doesNotMatch(html, /<script/i);
    assert.match(html, /&lt;script&gt;/);
    assert.ok(!subject.includes("<") && !subject.includes("alert"), "nothing a customer typed is in the subject");
  });
  test("escapeHtml handles the five special characters", () => {
    assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });
  test("the order number in the link is encoded", () => {
    assert.match(buildOrderEmail("placed", order({ number: "TT 1&2" }), ctx).html, /order=TT%201%262/);
  });
});

describe("email is off unless both the key and the sender are set", () => {
  test("missing or blank values mean off", () => {
    assert.equal(mailConfigFrom({}), null);
    assert.equal(mailConfigFrom({ RESEND_API_KEY: "re_x" }), null);
    assert.equal(mailConfigFrom({ EMAIL_FROM: "ToyTale <orders@shop.example>" }), null);
    assert.equal(mailConfigFrom({ RESEND_API_KEY: "  ", EMAIL_FROM: "ToyTale <orders@shop.example>" }), null);
  });
  test("both set means on, and a reply-to is optional", () => {
    assert.deepEqual(mailConfigFrom({ RESEND_API_KEY: " re_x ", EMAIL_FROM: " ToyTale <orders@shop.example> " }), { apiKey: "re_x", from: "ToyTale <orders@shop.example>", replyTo: undefined });
    assert.equal(mailConfigFrom({ RESEND_API_KEY: "re_x", EMAIL_FROM: "a@b.co", EMAIL_REPLY_TO: "help@b.co" }).replyTo, "help@b.co");
  });
});

describe("the request sent to Resend", () => {
  const cfg = { apiKey: "re_test_key_123", from: "ToyTale <orders@shop.example>" };
  const mail = { to: "ayesha@example.com", subject: "We got your order TT-100250", text: "t", html: "<p>h</p>", idempotencyKey: "order/abc123/placed" };

  test("one POST with the key as a bearer token, a user agent, an idempotency key and the right body", async () => {
    let seen;
    const ok = await sendViaResend({ ...cfg, replyTo: "help@shop.example" }, mail, async (url, init) => {
      seen = { url, init };
      return new Response(JSON.stringify({ id: "1" }), { status: 200 });
    });
    assert.equal(ok, true);
    assert.equal(seen.url, RESEND_URL);
    assert.equal(seen.url, "https://api.resend.com/emails");
    assert.equal(seen.init.method, "POST");
    assert.equal(seen.init.headers.authorization, "Bearer re_test_key_123");
    assert.equal(seen.init.headers["content-type"], "application/json");
    assert.equal(seen.init.headers["idempotency-key"], "order/abc123/placed");
    assert.ok(seen.init.headers["user-agent"]);
    assert.ok(seen.init.signal, "has a timeout");
    assert.deepEqual(JSON.parse(seen.init.body), { from: cfg.from, to: ["ayesha@example.com"], subject: mail.subject, text: "t", html: "<p>h</p>", reply_to: "help@shop.example" });
  });

  test("no reply-to is sent when there is none", async () => {
    let body;
    await sendViaResend(cfg, mail, async (_u, init) => ((body = JSON.parse(init.body)), new Response("{}", { status: 200 })));
    assert.equal("reply_to" in body, false);
  });

  test("a refusal, a broken answer and a network error all return false, never throw, and never print the key", async () => {
    const logged = [];
    const original = console.error;
    console.error = (...args) => logged.push(args.join(" "));
    try {
      assert.equal(await sendViaResend(cfg, mail, async () => new Response(JSON.stringify({ name: "validation_error", message: "The domain is not verified." }), { status: 403 })), false);
      assert.equal(await sendViaResend(cfg, mail, async () => new Response("<html>bad gateway</html>", { status: 502 })), false);
      assert.equal(await sendViaResend(cfg, mail, async () => { throw new Error(`socket closed for key ${cfg.apiKey}`); }), false);
    } finally {
      console.error = original;
    }
    assert.equal(logged.length, 3);
    assert.match(logged[0], /403 validation_error/);
    assert.ok(logged.every((l) => !l.includes(cfg.apiKey)), "the key is never logged");
  });
});
