import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * The shop's contact email. The starter settings carry a placeholder address (hello@toytale.example). A live shop must
 * never show it to customers, and the policy sentences that name the email must still read well without it. The demo
 * keeps the placeholder so its pages look complete.
 */
const src = (...parts) => pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", ...parts)).href;
const { DEFAULT_SETTINGS, isSampleEmail, mergeSettings, publicEmail } = await import(src("data", "settings.ts"));
const { contentTokens } = await import(src("data", "content.ts"));
const { defaultContent } = await import(src("data", "content-defaults.ts"));
const { expandTokens, parseRich } = await import(src("lib", "richtext.ts"));

const REAL = "hello@toyshop.pk";
const withEmail = (email) => mergeSettings({ ...DEFAULT_SETTINGS, email });

/** Every link the visitor would get from this text. */
const linksIn = (text) => parseRich(text).flatMap((b) => (b.kind === "p" ? b.inlines : b.items.flat())).filter((i) => i.kind === "link");

/** The two default sentences that name the shop's email: your choices (privacy) and contact (terms). */
const emailSentences = (live) => {
  const { policies } = defaultContent(live);
  return [policies.privacy.sections.find((s) => s.id === "choices"), policies.terms.sections.find((s) => s.id === "contact")];
};

describe("the placeholder contact email", () => {
  test("is recognised in any case and with stray spaces, and a real address is not", () => {
    assert.equal(isSampleEmail(DEFAULT_SETTINGS.email), true);
    assert.equal(isSampleEmail(`  ${DEFAULT_SETTINGS.email.toUpperCase()} `), true);
    assert.equal(isSampleEmail(REAL), false);
  });

  test("is hidden in a live shop, shown in the demo, and a real address is always shown", () => {
    assert.equal(publicEmail(DEFAULT_SETTINGS, true), "");
    assert.equal(publicEmail(DEFAULT_SETTINGS, false), DEFAULT_SETTINGS.email);
    assert.equal(publicEmail(withEmail(REAL), true), REAL);
    assert.equal(publicEmail(withEmail(REAL), false), REAL);
  });
});

describe("the policy sentences that name the email", () => {
  test("a live shop without its own email points to the contact page and never shows the placeholder", () => {
    const tokens = contentTokens(DEFAULT_SETTINGS, true);
    assert.equal(tokens.email, "");
    for (const section of emailSentences(true)) {
      const text = expandTokens(section.body, tokens);
      assert.doesNotMatch(text, /toytale\.example|\{\{|\[\]\(|mailto:/);
      assert.deepEqual(linksIn(text).map((l) => l.href), ["/contact"]);
    }
  });

  test("a live shop with its own email gives both the address and the contact page", () => {
    const tokens = contentTokens(withEmail(REAL), true);
    assert.equal(tokens.email, REAL);
    for (const section of emailSentences(true)) {
      const text = expandTokens(section.body, tokens);
      assert.deepEqual(linksIn(text).map((l) => l.href), [`mailto:${REAL}`, "/contact"]);
      assert.match(text, new RegExp(REAL.replace(".", "\\.")));
    }
  });

  test("the demo keeps the placeholder so its pages look complete", () => {
    const tokens = contentTokens(DEFAULT_SETTINGS, false);
    assert.equal(tokens.email, DEFAULT_SETTINGS.email);
    for (const section of emailSentences(false)) {
      assert.deepEqual(linksIn(expandTokens(section.body, tokens)).map((l) => l.href), [`mailto:${DEFAULT_SETTINGS.email}`, "/contact"]);
    }
  });

  test("no default page text still uses the email word by itself (it would print an empty link)", () => {
    for (const live of [true, false]) {
      const { policies, faq } = defaultContent(live);
      const everything = JSON.stringify([policies, faq]);
      assert.doesNotMatch(everything, /\{\{\s*email\s*\}\}/);
    }
  });
});
