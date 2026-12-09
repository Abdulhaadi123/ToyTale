// ToyTale: replace the made-up starter toys with the real catalogue (108 toys: names, prices and pictures from the sheet).
//
// HOW TO RUN (about two minutes):
//   1. The site must have the latest code (the "Other brands" brand and /catalog/real-catalog.json). Log in to the admin on that site
//      and open  /admin/products.
//   2. Press F12, open the "Console" tab, paste this whole file, press Enter. Watch the lines it prints.
//   3. Run it again any time: toys that already exist are skipped, and the later steps are repeated safely.
//
// It uses your own admin login and the shop's normal admin checks. Nothing is sent anywhere else.
// Order of work: (1) add the toys  (2) fill the 7 collections  (3) set the home page's featured toys  (4) delete the made-up toys
// (5) switch off the categories that are now empty. Steps 2 to 5 only start when step 1 had no failures.

const PUBLISH = true;          // true = the new toys are shown in the shop. false = added as hidden drafts.
const STOCK = 10;              // units in stock for every new toy. CHANGE THIS to your real stock (Admin > Inventory) before real orders.
const REMOVE_SAMPLES = true;   // delete the made-up starter toys (the 6 ToyTale story toys are locked by the shop and stay)

(async () => {
  const call = async (path, init = {}) => {
    const res = await fetch(path, { credentials: "same-origin", ...init, headers: { "content-type": "application/json" } });
    let json = null;
    try { json = await res.json(); } catch {}
    return { status: res.status, json };
  };
  const send = (method, path, body) => call(path, { method, body: JSON.stringify(body) });
  const why = (r) => (r.json && r.json.error ? r.json.error.message + " " + JSON.stringify(r.json.error.fields || {}) : "status " + r.status);

  const list = await call("/api/admin/products");
  if (list.status !== 200) { console.error("This page is not signed in as the shop admin (status " + list.status + "). Log in at /login, open /admin/products, and run it again."); return; }
  const cat = await (await fetch("/catalog/real-catalog.json")).json().catch(() => null);
  if (!cat || !cat.products) { console.error("Could not read /catalog/real-catalog.json: this site does not have the latest code yet."); return; }

  // 1. add the toys
  const idOf = new Map(list.json.products.map((p) => [p.slug, p.id]));
  const names = new Set(list.json.products.map((p) => String(p.name).toLowerCase()));
  let added = 0, skipped = 0, failed = 0;
  for (const product of cat.products) {
    if (idOf.has(product.slug) || names.has(product.name.toLowerCase())) { skipped++; continue; }
    const r = await send("POST", "/api/admin/products", { ...product, published: PUBLISH, stock: STOCK });
    if (r.status === 201) { added++; idOf.set(product.slug, r.json.product.id); console.log("added:", product.name); }
    else {
      failed++; console.error("FAILED:", product.name, "->", why(r));
      if (r.status === 422 && /brand/i.test(why(r))) { console.error("The shop does not know the brand 'other' yet: this site has not got the latest code. Stop here."); break; }
      if (r.status === 401 || r.status === 403) break;
    }
    await new Promise((x) => setTimeout(x, 250));
  }
  console.log("Step 1 done: added " + added + ", already there " + skipped + ", failed " + failed + ".");
  if (failed) { console.error("Some toys failed, so the later steps were not run. Fix the cause above and run this again."); return; }
  const ids = (slugs) => slugs.map((s) => idOf.get(s)).filter(Boolean);

  // 2. the collections
  for (const [id, slugs] of Object.entries(cat.collections)) {
    const r = await send("PUT", "/api/admin/collections/" + id, { productIds: ids(slugs) });
    console.log(r.status === 200 ? "collection updated: " + id : "collection FAILED: " + id + " -> " + why(r));
  }

  // 3. the home page: the toys on the hills and the sideways row
  const content = await call("/api/admin/content");
  if (content.status === 200) {
    const hero = await send("PUT", "/api/admin/content/hero", { ...content.json.content.hero, picks: ids(cat.hero).slice(0, 3) });
    const feat = await send("PUT", "/api/admin/content/featured", { ...content.json.content.featured, productIds: ids(cat.featured) });
    console.log("home page toys:", hero.status === 200 ? "hero ok" : "hero FAILED " + why(hero), feat.status === 200 ? "featured ok" : "featured FAILED " + why(feat));
  }

  // 4. delete the made-up toys
  if (REMOVE_SAMPLES) {
    const story = new Set(cat.storyIds);
    const now = await call("/api/admin/products");
    const have = new Set(now.json.products.map((p) => p.id));
    let removed = 0;
    for (const id of cat.sampleIds) {
      if (story.has(id) || !have.has(id)) continue;
      const r = await call("/api/admin/products/" + id, { method: "DELETE" });
      if (r.status === 200) removed++; else console.error("could not delete " + id + ": " + why(r));
    }
    console.log("Step 4 done: " + removed + " made-up toys deleted (the 6 story toys stay).");
  }

  // 5. switch off the categories with no toy in them
  const cats = await call("/api/admin/categories");
  const settings = await call("/api/admin/settings");
  if (cats.status === 200 && settings.status === 200) {
    const empty = cats.json.categories.filter((c) => c.productCount === 0).map((c) => c.id);
    const hidden = Array.from(new Set([...(settings.json.settings.hiddenCategories || []), ...empty]));
    const r = await send("PUT", "/api/admin/settings", { hiddenCategories: hidden });
    console.log(r.status === 200 ? "empty categories switched off: " + (empty.join(", ") || "none") : "categories FAILED " + why(r));
  }
  console.log("All done. Reload the shop. Set the real price and stock of each toy in Admin > Products / Inventory.");
})();
