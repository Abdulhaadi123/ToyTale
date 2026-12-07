import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Joining the saved toys of a browser with the ones on the account. The point of the helper is to say what really has to
 * change: a signed-in customer opens many pages, and a save that changes nothing is still a database write.
 */
const src = (...parts) => pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", ...parts)).href;
const { mergeWishlists } = await import(src("lib", "account", "wishlist-merge.ts"));

describe("merging a browser wishlist with the account wishlist", () => {
  test("two lists that agree change nothing and save nothing, even in another order", () => {
    const m = mergeWishlists(["a", "b", "c"], ["c", "a", "b"]);
    assert.deepEqual(m.all, ["a", "b", "c"]);
    assert.equal(m.changesBrowser, false);
    assert.equal(m.changesAccount, false);
  });

  test("two empty lists change nothing", () => {
    const m = mergeWishlists([], []);
    assert.deepEqual(m.all, []);
    assert.equal(m.changesBrowser, false);
    assert.equal(m.changesAccount, false);
  });

  test("toys saved before signing in are added to the account", () => {
    const m = mergeWishlists(["a", "b"], ["a"]);
    assert.deepEqual(m.all, ["a", "b"]);
    assert.equal(m.changesBrowser, false);
    assert.equal(m.changesAccount, true);
  });

  test("a fresh browser picks up what the account already has and saves nothing", () => {
    const m = mergeWishlists([], ["x", "y"]);
    assert.deepEqual(m.all, ["x", "y"]);
    assert.equal(m.changesBrowser, true);
    assert.equal(m.changesAccount, false);
  });

  test("each side gets what the other had, the browser's toys first and no toy twice", () => {
    const m = mergeWishlists(["a", "b"], ["b", "c"]);
    assert.deepEqual(m.all, ["a", "b", "c"]);
    assert.equal(m.changesBrowser, true);
    assert.equal(m.changesAccount, true);
  });

  test("the lists it was given are left as they were", () => {
    const browser = ["a"];
    const account = ["b"];
    mergeWishlists(browser, account);
    assert.deepEqual(browser, ["a"]);
    assert.deepEqual(account, ["b"]);
  });
});
