import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * A live shop that has not entered real bank details does not take bank transfers, so no page may talk about bank-transfer
 * orders as if it did. The demo keeps the wording so its pages look complete, and a shop with a real account gets it back.
 */
const src = (...parts) => pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", ...parts)).href;
const { DEFAULT_SETTINGS, bankTransferEnabled, mergeSettings } = await import(src("data", "settings.ts"));
const { contentTokens, fillFaq } = await import(src("data", "content.ts"));
const { defaultContent } = await import(src("data", "content-defaults.ts"));
const { expandTokens } = await import(src("lib", "richtext.ts"));

const withRealBank = mergeSettings({ ...DEFAULT_SETTINGS, bank: { bankName: "Real Bank", accountTitle: "Toy Shop", accountNumber: "0011223344", iban: "PK36REAL0000001123456702" } });

/** Every sentence of the shipped policies and FAQ for one shop, with the placeholders filled in. */
const wording = (settings, live) => {
  const tokens = contentTokens(settings, live);
  const content = defaultContent(live);
  const policies = Object.values(content.policies).flatMap((p) => [p.intro, ...p.sections.map((s) => s.body)]);
  const faq = fillFaq(content.faq, tokens).flatMap((g) => g.items.flatMap((i) => [i.q, i.a]));
  return [...policies.map((t) => expandTokens(t, tokens)), ...faq].join("\n");
};

describe("bank transfer in the shipped wording", () => {
  test("a live shop with the sample account does not offer bank transfer and never mentions bank-transfer orders", () => {
    assert.equal(bankTransferEnabled(DEFAULT_SETTINGS, true), false);
    assert.equal(contentTokens(DEFAULT_SETTINGS, true).bankRefundNote, "");
    assert.doesNotMatch(wording(DEFAULT_SETTINGS, true), /bank transfer orders/i);
  });

  test("the refund sentence still reads well and says cash on delivery orders are refunded by bank transfer", () => {
    const refunds = defaultContent(true).policies.returns.sections.find((s) => s.id === "refunds");
    const text = expandTokens(refunds.body, contentTokens(DEFAULT_SETTINGS, true));
    assert.match(text, /Cash on delivery orders are refunded by bank transfer to an account you give us\.\n\n/);
    assert.doesNotMatch(text, /\{\{/);
  });

  test("a live shop with a real account gets the bank-transfer refund sentence and the FAQ answer", () => {
    assert.equal(bankTransferEnabled(withRealBank, true), true);
    assert.match(wording(withRealBank, true), /Bank transfer orders are refunded to the account the payment came from\./);
    assert.match(wording(withRealBank, true), /How does bank transfer work\?/);
  });

  test("the demo keeps the wording", () => {
    assert.match(wording(DEFAULT_SETTINGS, false), /Bank transfer orders are refunded to the account the payment came from\./);
  });

  test("a live shop with the sample account has no bank-transfer question in the FAQ", () => {
    assert.doesNotMatch(wording(DEFAULT_SETTINGS, true), /How does bank transfer work/);
  });
});
