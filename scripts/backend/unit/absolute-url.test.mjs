import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Search engines and share previews need the full address of a product picture. A picture from the site's own /images
 * folder is a path, a photo uploaded to Cloudinary already is a full address; putting the site in front of the second
 * one gives an address that does not exist.
 */
const src = (...parts) => pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", ...parts)).href;
const { absoluteUrl } = await import(src("lib", "site.ts"));

describe("the full address of a picture", () => {
  test("a picture in the site's own images folder gets the site in front", () => {
    assert.equal(absoluteUrl("https://shop.example", "/images/coding-bot.jpg"), "https://shop.example/images/coding-bot.jpg");
  });

  test("a photo on Cloudinary is already a full address and is left alone", () => {
    const photo = "https://res.cloudinary.com/demo/image/upload/v1796668657/toytale/products/abc.jpg";
    assert.equal(absoluteUrl("https://shop.example", photo), photo);
  });

  test("an http address is left alone too", () => {
    assert.equal(absoluteUrl("https://shop.example", "http://localhost:9199/v0/b/x/o/p.jpg"), "http://localhost:9199/v0/b/x/o/p.jpg");
  });

  test("a path without the leading slash still joins with one slash", () => {
    assert.equal(absoluteUrl("https://shop.example", "images/a.jpg"), "https://shop.example/images/a.jpg");
  });
});
