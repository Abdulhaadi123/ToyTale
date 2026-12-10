import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Browser, adminBrowser, clearAuth, clearFirestore, readDoc } from "./helpers.mjs";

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

describe("a clean start: only the six story toys", () => {
  test("copies just those toys, with no sample coupons and no made-up ratings", async () => {
    const res = await admin.post("/api/admin/import", { toys: "story", samples: true });
    assert.equal(res.status, 200, res.text);
    assert.deepEqual(res.json.result.products, { created: 6, skipped: 0, replaced: 0 });
    assert.deepEqual(res.json.result.coupons, { created: 0, skipped: 0 });
    assert.equal(res.json.result.settingsCreated, true);

    assert.equal(await readDoc("coupons/WELCOME10"), null, "the sample coupons are not copied");
    assert.equal((await readDoc("settings/store")).sampleContent, false, "no sample content is showing");

    const stored = (await admin.get("/api/admin/products")).json;
    assert.equal(stored.imported, true);
    assert.equal(stored.products.length, 6);
    assert.ok(stored.products.every((p) => p.rating === 0 && p.reviews === 0), "no made-up star ratings");
    assert.equal((await publicProducts()).length, 0, "the six made-up story toys are stored but never shown");
  });

  test("the rest of the starter toys can still be added later, and edits are kept", async () => {
    await admin.patch("/api/admin/products/sensory-cube", { stock: 3 });
    const all = await admin.post("/api/admin/import", { samples: false });
    assert.equal(all.status, 200, all.text);
    assert.deepEqual(all.json.result.products, { created: 91, skipped: 6, replaced: 0 });
    assert.equal((await readDoc("products/sensory-cube")).stock, 3, "an edit made before is not undone");
    assert.equal((await publicProducts()).length, 91, "the shop shows the 91 sample toys, never the six made-up ones");
  });
});
