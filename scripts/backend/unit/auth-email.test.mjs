import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** The "confirm your email" and "reset your password" emails: the wording, the link, and what must never get in. */
const src = (...parts) => pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", ...parts)).href;
const { buildAuthEmail } = await import(src("lib", "account", "auth-email.ts"));

const ctx = { shopName: "ToyTale", email: "hello@shop.example" };
const link = "https://project.firebaseapp.com/__/auth/action?mode=verifyEmail&oobCode=abc123&apiKey=k";

describe("account emails", () => {
  test("verify: greets by first name, has the button and the plain link in both versions", () => {
    const { subject, text, html } = buildAuthEmail("verify", { link, name: "Ayesha Khan" }, ctx);
    assert.equal(subject, "Confirm your email for ToyTale");
    assert.match(text, /Welcome to ToyTale, Ayesha!/);
    assert.ok(text.includes(link), "the plain-text version carries the full link");
    assert.match(html, />Confirm my email</);
    assert.ok(html.includes(link.replace(/&/g, "&amp;")), "the link is escaped in the HTML, and not changed");
    assert.match(text, /hello@shop\.example/);
  });

  test("reset: says what it is for and that ignoring it is safe", () => {
    const { subject, text, html } = buildAuthEmail("reset", { link }, ctx);
    assert.equal(subject, "Reset your ToyTale password");
    assert.match(text, /Choose a new password/);
    assert.match(text, /ignore this email/);
    assert.match(html, />Reset my password</);
  });

  test("a name that is only markup cannot break the page", () => {
    const { html, subject } = buildAuthEmail("verify", { link, name: `<script>alert(1)</script>` }, ctx);
    assert.doesNotMatch(html, /<script/i);
    assert.ok(!subject.includes("<"));
  });

  test("a link that is not https is refused", () => {
    assert.throws(() => buildAuthEmail("reset", { link: "javascript:alert(1)" }, ctx));
    assert.throws(() => buildAuthEmail("reset", { link: "http://example.com/x" }, ctx));
  });
});
