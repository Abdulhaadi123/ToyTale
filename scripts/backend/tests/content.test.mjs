import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Browser, PROJECT, adminBrowser, clearAuth, clearFirestore, signedUpBrowser } from "./helpers.mjs";

let admin;
const guest = () => new Browser();
const page = async (path) => (await guest().get(path)).text;
/** What a visitor can read: the page without its scripts (the footer's wording is also passed to the browser inside them). */
const visible = (html) => html.replace(/<script[\s\S]*?<\/script>/g, "");
const put = (key, body) => admin.put(`/api/admin/content/${key}`, body);
const reset = (key) => admin.del(`/api/admin/content/${key}`);

/** Write a document straight into the emulator, the way a damaged or old record would already be there. */
async function writeDoc(path, fields) {
  const res = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, {
    method: "PATCH",
    headers: { authorization: "Bearer owner", "content-type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  assert.ok(res.ok, await res.text());
}

const hero = (overrides = {}) => ({
  eyebrow: "Eid collection",
  title: "Gifts that spark joy.",
  subtitle: "Handpicked toys for every age. Return any toy within {{returnDays}} days{{freeOverClause}}.",
  primaryLabel: "See the gifts",
  primaryHref: "/category/gifts-collections",
  secondaryLabel: "By age",
  chips: ["Gift wrapping", "Fast courier", "{{returnDays}}-day returns"],
  picks: ["rainbow-stacker"],
  ...overrides,
});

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

describe("page text before the owner changes anything", () => {
  test("every page shows the wording that ships with the shop", async () => {
    const home = await page("/");
    assert.match(home, /Toys that make children curious\./);
    assert.match(home, /Educational toys · delivered across Pakistan/);
    assert.match(await page("/faq"), /How do I place an order\?/);
    assert.match(await page("/shipping"), /Delivery options/);
    assert.match(await page("/returns"), /7-day returns/);
    assert.match(await page("/privacy"), /What we collect/);
    assert.match(await page("/terms"), /Prices and payment/);
  });

  test("placeholders are filled in from the store settings, and cash on delivery is the only way to pay", async () => {
    const shipping = await page("/shipping");
    assert.match(shipping, /Standard delivery:<\/strong> 3–5 working days\. Rs 250, or free on orders of Rs 5,000 or more\./);
    assert.match(shipping, /Express delivery:<\/strong> 1–2 working days\. Rs 450\. Available in Karachi, Lahore/);
    assert.doesNotMatch(visible(shipping), /\{\{/, "no raw placeholder shows");
    assert.match(shipping, /Cash on delivery:<\/strong>/);
    assert.doesNotMatch(shipping, /Bank transfer/i, "bank transfer is not offered");
    const faq = await page("/faq");
    assert.match(faq, /We accept cash on delivery: you pay the courier in cash/);
    assert.doesNotMatch(faq, /How does bank transfer work\?/, "no question about a payment method the shop does not offer");
  });

  test("the admin sees the current wording, the original wording and what has been changed", async () => {
    const view = (await admin.get("/api/admin/content")).json;
    assert.deepEqual(view.saved, {});
    assert.deepEqual(view.content, view.defaults);
    assert.equal(view.content.hero.title, "Toys that make children curious.");
    assert.ok(view.content.policies.shipping.sections.length >= 4);
    const returnDays = view.tokens.find((t) => t.name === "returnDays");
    assert.equal(returnDays.value, "7");
    assert.ok(view.tokens.length >= 10);
  });
});

describe("the home page opening", () => {
  test("a new headline, text and buttons show at once, with placeholders filled in", async () => {
    const saved = await put("hero", hero());
    assert.equal(saved.status, 200, saved.text);
    const home = await page("/");
    assert.match(home, /Gifts that spark joy\./);
    assert.match(home, /Eid collection/);
    assert.match(home, /Return any toy within 7 days, free delivery over Rs 5,000\./);
    assert.match(home, /See the gifts/);
    assert.match(home, /href="\/category\/gifts-collections"/);
    assert.match(home, /Gift wrapping/);
    assert.doesNotMatch(home, /Toys that make children curious\./);
    assert.deepEqual((await admin.get("/api/admin/content")).json.saved.hero !== undefined, true);
  });

  test("free delivery disappears from the sentence when the limit is switched off, and the days follow the settings", async () => {
    assert.equal((await admin.put("/api/admin/settings", { freeShippingThreshold: 0, returnWindowDays: 14 })).status, 200);
    const home = await page("/");
    assert.match(home, /Return any toy within 14 days\./);
    assert.doesNotMatch(home, /free delivery over/);
    assert.equal((await admin.put("/api/admin/settings", { freeShippingThreshold: 5000, returnWindowDays: 7 })).status, 200);
  });

  test("going back to the original wording works, and only once", async () => {
    assert.equal((await reset("hero")).status, 200);
    assert.match(await page("/"), /Toys that make children curious\./);
    assert.equal((await reset("hero")).status, 404);
  });

  test("the hand-picked toys row follows the owner's choice", async () => {
    const before = await page("/");
    assert.match(before, /Toys worth the scroll/);
    const saved = await put("featured", { eyebrow: "Gift ideas", title: "Under one roof", buttonLabel: "See all gifts", productIds: ["rainbow-stacker", "cloud-rattle-set", "sensory-cube", "solar-puzzle"] });
    assert.equal(saved.status, 200, saved.text);
    const home = await page("/");
    assert.match(home, /Under one roof/);
    assert.match(home, /Gift ideas/);
    assert.match(home, /See all gifts/);
    assert.doesNotMatch(home, /Toys worth the scroll/);
    assert.equal((await reset("featured")).status, 200);
  });
});

describe("the FAQ", () => {
  test("the owner's questions replace the shipped ones; links and placeholders work; the search engines get plain text", async () => {
    const saved = await put("faq", [
      {
        title: "Gifts",
        items: [
          { q: "Do you wrap gifts?", a: "Yes, for **free**. Tell us in the [contact page](/contact). Returns take {{returnDays}} days.\n\n- Birthday paper\n- Eid paper" },
          { q: "Is there a hidden question?", a: "{{expressName}}" },
        ],
      },
    ]);
    assert.equal(saved.status, 200, saved.text);
    const faq = await page("/faq");
    assert.match(faq, /Do you wrap gifts\?/);
    assert.match(faq, /<strong>free<\/strong>/);
    assert.match(faq, /<a href="\/contact">contact page<\/a>/);
    assert.match(faq, /Returns take 7 days\./);
    assert.match(faq, /<li>Birthday paper<\/li>/);
    assert.doesNotMatch(faq, /How do I place an order\?/);
    assert.match(faq, /"acceptedAnswer":\{"@type":"Answer","text":"Yes, for free\. Tell us in the contact page\. Returns take 7 days\. Birthday paper Eid paper"\}/);
    assert.match(faq, /id="gifts"/);
  });

  test("a question whose answer comes out empty is left out", async () => {
    const faq = await page("/faq");
    // express delivery exists in the starter settings, so its name is not empty: the question stays
    assert.match(faq, /Is there a hidden question\?/);
    assert.equal((await admin.put("/api/admin/settings", { delivery: [{ id: "standard", label: "Standard delivery", eta: "3–5 working days", fee: 250 }] })).status, 200);
    const without = await page("/faq");
    assert.doesNotMatch(without, /Is there a hidden question\?/);
    assert.match(without, /Do you wrap gifts\?/);
  });

  test("a question saved earlier with a placeholder that no longer exists is left out, never shown as raw text", async () => {
    const saved = await put("faq", [
      { title: "Paying", items: [{ q: "How does bank transfer work?", a: "{{bankTransferHow}}" }, { q: "When do I pay?", a: "When the parcel arrives." }] },
    ]);
    assert.equal(saved.status, 200, saved.text);
    const faq = await page("/faq");
    assert.match(faq, /When do I pay\?/);
    assert.doesNotMatch(faq, /How does bank transfer work\?/);
    assert.doesNotMatch(visible(faq), /\{\{/);
    assert.equal((await reset("faq")).status, 200);
    const shipped = await page("/faq");
    assert.match(shipped, /How can I pay\?/);
    assert.doesNotMatch(shipped, /bank transfer/i);
    assert.match(await page("/shipping"), /Cash on delivery:<\/strong>/);
  });
});

describe("the policy pages", () => {
  test("rewritten sections show with formatting, safe links and placeholders; nothing from the text can inject markup", async () => {
    // a live shop hides the starter placeholder address, so the shop first gets a real one
    assert.equal((await admin.put("/api/admin/settings", { email: "orders@toytale.pk" })).status, 200);
    const saved = await put("policy-returns", {
      intro: "Our promise to {{storeName}} customers.",
      sections: [
        { title: "Within {{returnDays}} days", body: "Send it back **unused**. Write to [{{email}}](mailto:{{email}}) or see [contact](/contact).\n\n- Keep the box\n- Keep the receipt" },
        { title: "Be careful", body: "<script>alert(1)</script> and [bad](javascript:alert(1)) and [also bad](//evil.example) and [fine](https://example.org/x)" },
        { title: "Be careful", body: "A second section with the same title." },
      ],
    });
    assert.equal(saved.status, 200, saved.text);
    const html = await page("/returns");
    assert.match(html, /Our promise to ToyTale customers\./);
    assert.match(html, /Within 7 days/);
    assert.match(html, /<strong>unused<\/strong>/);
    assert.match(html, /<a href="mailto:orders@toytale\.pk">orders@toytale\.pk<\/a>/);
    assert.match(html, /<li>Keep the box<\/li>/);
    assert.doesNotMatch(html, /<script>alert\(1\)/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/, "a pasted tag is shown as text");
    assert.doesNotMatch(html, /href="javascript:/i);
    assert.doesNotMatch(html, /href="\/\/evil/i);
    assert.match(html, /<a href="https:\/\/example\.org\/x"[^>]*rel="noopener noreferrer"/);
    assert.match(html, /id="be-careful"/);
    assert.match(html, /id="be-careful-2"/, "two sections with the same title still get different anchors");
    assert.equal((await admin.put("/api/admin/settings", { email: "hello@toytale.example" })).status, 200);
  });

  test("the shipped privacy policy and terms are complete, and no opening hours are shown anywhere", async () => {
    const privacy = visible(await page("/privacy"));
    for (const heading of ["Who we are", "What we collect", "Our voice assistant, Tally", "Who we share it with", "Where your information is kept", "How long we keep it", "Your choices"]) {
      assert.match(privacy, new RegExp(heading), `privacy: ${heading}`);
    }
    const terms = visible(await page("/terms"));
    for (const heading of ["About these terms", "Orders", "Prices and payment", "Discount codes and offers", "Liability", "Governing law"]) {
      assert.match(terms, new RegExp(heading), `terms: ${heading}`);
    }
    for (const path of ["/", "/contact", "/shipping", "/privacy", "/terms"]) {
      assert.doesNotMatch(visible(await page(path)), /Mon – Sat|10am – 6pm/, `${path} shows no opening hours`);
    }
  });

  test("the numbers in the text follow the settings", async () => {
    assert.equal((await admin.put("/api/admin/settings", { returnWindowDays: 21 })).status, 200);
    assert.match(await page("/returns"), /Within 21 days/);
    assert.equal((await admin.put("/api/admin/settings", { returnWindowDays: 7 })).status, 200);
  });

  test("going back restores the shipped text; the other pages were never touched", async () => {
    assert.equal((await reset("policy-returns")).status, 200);
    const html = await page("/returns");
    assert.match(html, /7-day returns/);
    assert.match(html, /What we cannot take back/);
    assert.doesNotMatch(html, /Our promise to/);
    assert.match(await page("/terms"), /Prices and payment/);
  });

  test("the sample-policy notice stays until the owner confirms the text", async () => {
    assert.match(await page("/terms"), /Sample policy\./);
    assert.equal((await admin.put("/api/admin/settings", { policiesReviewed: true })).status, 200);
    assert.doesNotMatch(await page("/terms"), /Sample policy\./);
    assert.equal((await admin.put("/api/admin/settings", { policiesReviewed: false })).status, 200);
  });
});

describe("footer links, search suggestions and social profiles", () => {
  test("the footer shows the owner's links and line, and the search box gets the owner's popular searches", async () => {
    const saved = await put("links", {
      shop: [{ label: "Gift boxes", href: "/category/gifts-collections" }, { label: "Sale", href: "/shop?sale=1" }],
      care: [{ label: "Help", href: "/faq" }],
      company: [{ label: "Our workshop", href: "/about" }],
      popularSearches: ["Eid gifts", "Wooden train"],
      footerBlurb: "Toys chosen with love. Pay by {{paymentNamesOr}}.",
    });
    assert.equal(saved.status, 200, saved.text);
    const html = await page("/contact");
    assert.match(html, /Gift boxes/);
    assert.match(html, /Our workshop/);
    assert.match(html, /Toys chosen with love\. Pay by cash on delivery\./);
    assert.match(html, /Eid gifts/);
    assert.doesNotMatch(html, /Track your order/, "the shipped links are replaced");
    assert.equal((await reset("links")).status, 200);
    assert.match(await page("/contact"), /Track your order/);
  });

  test("social profiles are saved in the settings and shown in the footer", async () => {
    assert.doesNotMatch(await page("/contact"), /instagram\.com\/toytale/);
    const saved = await admin.put("/api/admin/settings", { social: { instagram: "https://instagram.com/toytale", facebook: "https://facebook.com/toytale", tiktok: "", youtube: "", pinterest: "" } });
    assert.equal(saved.status, 200, saved.text);
    const html = await page("/contact");
    assert.match(html, /href="https:\/\/instagram\.com\/toytale"/);
    assert.match(html, /href="https:\/\/facebook\.com\/toytale"/);
    assert.doesNotMatch(html, /tiktok\.com/);
    const bad = await admin.put("/api/admin/settings", { social: { instagram: "javascript:alert(1)", facebook: "", tiktok: "", youtube: "", pinterest: "" } });
    assert.equal(bad.status, 422);
    assert.ok(bad.json.error.fields["social.instagram"]);
    assert.equal((await admin.put("/api/admin/settings", { social: { instagram: "http://insecure.example", facebook: "", tiktok: "", youtube: "", pinterest: "" } })).status, 422);
    assert.equal((await admin.put("/api/admin/settings", { social: { instagram: "", facebook: "", tiktok: "", youtube: "", pinterest: "" } })).status, 200);
  });
});

describe("what is refused", () => {
  test("bad text is refused with a message for the field", async () => {
    const badLink = await put("hero", hero({ primaryHref: "javascript:alert(1)" }));
    assert.equal(badLink.status, 422);
    assert.ok(badLink.json.error.fields.primaryHref);
    assert.equal((await put("hero", hero({ title: "" }))).status, 422);
    assert.equal((await put("hero", hero({ chips: ["a", "b", "c", "d"] }))).status, 422);
    assert.equal((await put("faq", [])).status, 422);
    assert.equal((await put("faq", [{ title: "Empty", items: [] }])).status, 422);
    assert.equal((await put("policy-terms", { intro: "", sections: [] })).status, 422);
    assert.equal((await put("policy-terms", { intro: "", sections: [{ title: "No words", body: "" }] })).status, 422);
    assert.equal((await put("links", { shop: [{ label: "Bad", href: "ftp://x" }], care: [], company: [], popularSearches: [], footerBlurb: "" })).status, 422);
    assert.equal((await put("hero", "not an object")).status, 422);
  });

  test("an unknown part is not found; resetting something never changed says so", async () => {
    assert.equal((await put("homepage", hero())).status, 404);
    assert.equal((await reset("nothing")).status, 404);
    assert.equal((await reset("faq")).status, 404);
  });

  test("only the admin can read or change the text", async () => {
    const { browser: customer } = await signedUpBrowser();
    for (const [b, status] of [[guest(), 401], [customer, 403]]) {
      assert.equal((await b.get("/api/admin/content")).status, status);
      assert.equal((await b.put("/api/admin/content/hero", hero())).status, status);
      assert.equal((await b.del("/api/admin/content/hero")).status, status);
    }
    assert.equal((await guest().put("/api/admin/content/hero", hero(), { "sec-fetch-site": "cross-site", origin: "https://evil.example" })).status, 403);
  });

  test("a saved record that no longer fits the rules is ignored, and the page falls back to the shipped wording", async () => {
    await writeDoc("content/hero", { data: { mapValue: { fields: { title: { stringValue: "" }, primaryHref: { stringValue: "javascript:alert(1)" } } } }, updatedAt: { stringValue: new Date().toISOString() } });
    const html = await page("/");
    assert.match(html, /Toys that make children curious\./);
    assert.doesNotMatch(html, /javascript:alert/);
    assert.equal((await reset("hero")).status, 200);
  });
});

describe("a database that has never been seeded", () => {
  test("the first read copies the starter wording into the database, once, and nothing is shown as changed", async () => {
    await clearFirestore();
    const view = (await admin.get("/api/admin/content")).json;
    assert.equal(view.content.hero.title, "Toys that make children curious.");
    assert.deepEqual(view.saved, {}, "the starter wording is not 'changed'");
    const raw = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/content`, { headers: { authorization: "Bearer owner" } });
    const names = ((await raw.json()).documents ?? []).map((d) => d.name.split("/").pop()).sort();
    assert.deepEqual(names, ["_meta", "faq", "featured", "hero", "links", "policy-privacy", "policy-returns", "policy-shipping", "policy-terms"], "every part now lives in the database");
  });
});
