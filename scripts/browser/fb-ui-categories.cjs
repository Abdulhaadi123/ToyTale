// Browser check of the editable categories (LIVE mode, against the Firebase emulators): the owner adds, edits, reorders, hides and
// deletes categories, and the shop follows (shop page, category page, the product form).
const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3399";
const AUTH = "127.0.0.1:9099", FS = "127.0.0.1:8080", PROJECT = "demo-toytale";
const ADMIN = { email: "admin@toytale.test", password: "owner password 2026" };
const results = [];
const ok = (n, c, x = "") => { results.push(!!c); console.log(c ? "OK  " : "FAIL", n, x); };
const hdr = { "content-type": "application/json", origin: BASE, "sec-fetch-site": "same-origin", "x-forwarded-for": "198.51.100.66" };
const jar = new Map();
async function call(method, path, body) {
  const res = await fetch(BASE + path, { method, headers: { ...hdr, ...(jar.size ? { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" });
  for (const line of res.headers.getSetCookie?.() ?? []) { const [pair] = line.split(";"); const i = pair.indexOf("="); jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim()); }
  const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch {}
  return { status: res.status, json };
}
async function setupShop() {
  await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: "DELETE" });
  await fetch(`http://${FS}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
  await call("POST", "/api/auth/register", { name: "Shop Owner", email: ADMIN.email, phone: "0321 7654321", password: ADMIN.password });
  const codes = (await (await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()).oobCodes;
  const link = codes.filter((c) => c.email === ADMIN.email && c.requestType === "VERIFY_EMAIL").pop();
  await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update?key=emulator-key`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ oobCode: link.oobCode }) });
  await new Promise((r) => setTimeout(r, 1200));
  jar.clear();
  const login = await call("POST", "/api/auth/login", ADMIN);
  if (login.json?.user?.role !== "admin") throw new Error("admin login failed");
  const imp = await call("POST", "/api/admin/import", { samples: true });
  if (imp.status !== 200) throw new Error("import failed");
}
const html = async (path) => { const r = await fetch(BASE + path); return { status: r.status, text: await r.text() }; };

(async () => {
  await setupShop();
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 1000 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); sessionStorage.setItem("tt-dock-hint", "1"); } catch {} });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|GL Driver|GPU stall|Encountered a script tag while rendering React component/.test(m.text())) errs.push(`${page.url().replace(BASE, "")} ${m.text().slice(0, 600)}`); });
  page.on("pageerror", (e) => errs.push(`${page.url().replace(BASE, "")} pageerror ${String(e).slice(0, 300)}`));
  const shots = `${__dirname}/shots`;
  const step = async (name, fn) => { try { const r = await fn(); ok(name, true, r ?? ""); } catch (e) { ok(name, false, String(e).split("\n")[0].slice(0, 300)); try { await page.screenshot({ path: `${shots}/categories-fail-${name.replace(/\W+/g, "-").slice(0, 40)}.png`, fullPage: true }); } catch {} } };
  const row = (name) => page.locator("tbody tr").filter({ hasText: name }).first();
  const categories = async () => (await call("GET", "/api/admin/categories")).json;

  await step("the owner opens Categories and sees the 20 that come with the shop", async () => {
    await page.goto(BASE + "/login?next=/admin", { waitUntil: "load" }); await page.waitForTimeout(1800);
    await page.locator("main").getByLabel("Email", { exact: true }).fill(ADMIN.email);
    await page.locator("main").getByLabel("Password", { exact: true }).fill(ADMIN.password);
    await page.getByRole("button", { name: /^Log in$/ }).first().click();
    await page.waitForURL((u) => u.pathname.startsWith("/admin"), { timeout: 40000 });
    await page.getByRole("link", { name: "Categories" }).first().click();
    await page.waitForURL("**/admin/categories", { timeout: 20000 });
    await page.getByRole("heading", { name: "Categories", exact: true }).waitFor({ timeout: 30000 });
    await page.waitForSelector("tbody tr", { timeout: 30000 });
    const n = await page.locator("tbody tr").count();
    if (n !== 20) throw new Error("rows: " + n);
    await page.screenshot({ path: `${shots}/categories-admin.png`, fullPage: true });
  });
  await step("an empty form is refused with messages next to the fields", async () => {
    await page.getByRole("button", { name: "Add a category" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Add the category" }).click();
    await dialog.getByText("Give the category a name.").waitFor({ timeout: 15000 });
    await dialog.getByText("Add one short line about it.").waitFor({ timeout: 5000 });
  });
  await step("adding a category: it appears in the list as the owner's own", async () => {
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name", { exact: true }).fill("Eid Gifts");
    await dialog.getByLabel("One short line about it").fill("Gifts that make Eid morning special.");
    await dialog.getByLabel("Buying guide, first paragraph").fill("Pick toys that suit the child's age and keep one for the quiet afternoon.");
    await dialog.getByLabel("Picture").selectOption("giftbox");
    await dialog.getByLabel("Colours").selectOption("berry");
    await dialog.getByLabel("Background colour").fill("#f1d6e1");
    await dialog.screenshot({ path: `${shots}/categories-dialog.png` });
    await dialog.getByRole("button", { name: "Add the category" }).click();
    await page.getByText("“Eid Gifts” was added.").waitFor({ timeout: 20000 });
    await row("Eid Gifts").getByText("Yours").waitFor({ timeout: 5000 });
    if ((await page.locator("tbody tr").count()) !== 21) throw new Error("21 rows expected");
  });
  await step("the shop shows it: the shop page and its own page", async () => {
    const shop = await html("/shop");
    if (!/href="\/category\/eid-gifts"/.test(shop.text)) throw new Error("not on /shop");
    const cat = await html("/category/eid-gifts");
    if (cat.status !== 200 || !/Pick toys that suit the child/.test(cat.text)) throw new Error("category page " + cat.status);
  });
  await step("the product form offers the new category straight away", async () => {
    await page.getByRole("link", { name: "Products" }).first().click();
    await page.waitForURL("**/admin/products", { timeout: 20000 });
    await page.getByRole("button", { name: "Add product" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Eid Gifts", exact: true }).waitFor({ timeout: 20000 });
    await page.keyboard.press("Escape");
  });
  await step("renaming a shipped category marks it Edited, and it can be put back", async () => {
    await page.getByRole("link", { name: "Categories" }).first().click();
    await page.waitForURL("**/admin/categories", { timeout: 20000 });
    await page.waitForSelector("tbody tr");
    await page.getByRole("button", { name: "Edit STEM Toys" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name", { exact: true }).fill("STEM & Robotics");
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await page.getByText("“STEM & Robotics” is updated in the shop.").waitFor({ timeout: 20000 });
    await row("STEM & Robotics").getByText("Edited").waitFor({ timeout: 5000 });
    const cat = await html("/category/stem-toys");
    if (!/STEM &amp; Robotics/.test(cat.text)) throw new Error("page not renamed");
    await page.getByRole("button", { name: "Put STEM & Robotics back to normal" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, put it back" }).click();
    await page.getByText("is back to how it came with the shop.").waitFor({ timeout: 20000 });
    await row("STEM Toys").waitFor({ timeout: 10000 });
    if (await row("STEM Toys").getByText("Edited").count()) throw new Error("still marked Edited");
  });
  await step("moving a category up changes the order in the shop", async () => {
    await page.getByRole("button", { name: "Move Eid Gifts up" }).click();
    await page.waitForTimeout(1200);
    const ids = (await categories()).categories.map((c) => c.id);
    if (ids.indexOf("eid-gifts") !== ids.length - 2) throw new Error("order: " + ids.slice(-3).join(","));
    const shop = await html("/shop");
    const a = shop.text.indexOf('href="/category/eid-gifts"'), b = shop.text.indexOf('href="/category/gifts-collections"');
    if (!(a > -1 && a < b)) throw new Error("the shop does not follow the new order");
  });
  await step("switching a category off hides its page; switching it on brings it back", async () => {
    await page.getByRole("switch", { name: /Eid Gifts/ }).click({ force: true });
    await row("Eid Gifts").getByText("Hidden").waitFor({ timeout: 15000 });
    const hidden = await html("/category/eid-gifts");
    if (hidden.status !== 404) throw new Error("hidden page status " + hidden.status);
    await page.getByRole("switch", { name: /Eid Gifts/ }).click({ force: true });
    await row("Eid Gifts").getByText("Shown").waitFor({ timeout: 15000 });
    if ((await html("/category/eid-gifts")).status !== 200) throw new Error("not back");
  });
  await step("a category with a toy in it cannot be deleted; an empty one can", async () => {
    const made = await call("POST", "/api/admin/products", {
      name: "Eid Gift Hamper", tag: "A little of everything for Eid.", brand: "little-oak", cats: ["eid-gifts"], age: [3, 8], price: 4500, sale: null, stock: 5,
      skills: ["creativity"], purposes: ["pretend-social"], desc: "A hamper with three small toys, wrapped and ready to hand over on the morning.", box: ["3 toys"], mat: "Beechwood", trending: false, bestseller: false, published: true,
    });
    if (made.status !== 201) throw new Error("product " + made.status + JSON.stringify(made.json).slice(0, 200));
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("tbody tr");
    await page.getByRole("button", { name: "Delete Eid Gifts" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, delete it" }).click();
    await page.getByText(/1 toy is still in this category/).waitFor({ timeout: 20000 });
    const toy = (await call("GET", "/api/admin/products")).json.products.find((p) => p.name === "Eid Gift Hamper");
    const moved = await call("PUT", `/api/admin/products/${toy.id}`, { name: "Eid Gift Hamper", tag: "A little of everything for Eid.", brand: "little-oak", cats: ["gifts-collections"], age: [3, 8], price: 4500, sale: null, stock: 5, skills: ["creativity"], purposes: ["pretend-social"], desc: "A hamper with three small toys, wrapped and ready to hand over on the morning.", box: ["3 toys"], mat: "Beechwood", trending: false, bestseller: false, published: true });
    if (moved.status !== 200) throw new Error("move " + moved.status);
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("tbody tr");
    await page.getByRole("button", { name: "Delete Eid Gifts" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, delete it" }).click();
    await page.getByText("“Eid Gifts” was deleted.").waitFor({ timeout: 20000 });
    if (await row("Eid Gifts").count()) throw new Error("row still there");
    if ((await html("/category/eid-gifts")).status !== 404) throw new Error("page still there");
  });
  await step("a shopper's filters and menus show the owner's changes after a reload", async () => {
    const v = await ctx.newPage();
    await v.goto(BASE + "/shop", { waitUntil: "load" });
    await v.waitForSelector("article", { timeout: 30000 });
    await v.waitForTimeout(1500);
    if (await v.getByText("Eid Gifts").count()) throw new Error("the deleted category still shows");
    await v.close();
  });

  ok("no console errors", errs.length === 0, errs.slice(0, 5).join(" | "));
  await browser.close();
  console.log(results.every(Boolean) ? "ALL PASSED" : "SOME FAILED");
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error("CRASH", e); process.exit(2); });
