// Browser check of the editable collections (LIVE mode, against the Firebase emulators): the owner adds a collection and picks its
// toys, edits a shipped one, reorders, switches off and deletes, and the shop follows.
const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3399";
const AUTH = "127.0.0.1:9099", FS = "127.0.0.1:8080", PROJECT = "demo-toytale";
const ADMIN = { email: "admin@toytale.test", password: "owner password 2026" };
const results = [];
const ok = (n, c, x = "") => { results.push(!!c); console.log(c ? "OK  " : "FAIL", n, x); };
const hdr = { "content-type": "application/json", origin: BASE, "sec-fetch-site": "same-origin", "x-forwarded-for": "198.51.100.55" };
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
  const step = async (name, fn) => { try { const r = await fn(); ok(name, true, r ?? ""); } catch (e) { ok(name, false, String(e).split("\n")[0].slice(0, 300)); try { await page.screenshot({ path: `${shots}/collections-fail-${name.replace(/\W+/g, "-").slice(0, 40)}.png`, fullPage: true }); } catch {} } };
  const row = (name) => page.locator("tbody tr").filter({ hasText: name }).first();
  const collections = async () => (await call("GET", "/api/admin/collections")).json.collections;
  const pick = async (dialog, typed, shown) => {
    await dialog.getByPlaceholder("Type a toy's name to add it…").fill(typed);
    await dialog.getByRole("button", { name: shown }).first().click();
  };

  await step("the owner opens Collections and sees the seven that come with the shop", async () => {
    await page.goto(BASE + "/login?next=/admin", { waitUntil: "load" }); await page.waitForTimeout(1800);
    await page.locator("main").getByLabel("Email", { exact: true }).fill(ADMIN.email);
    await page.locator("main").getByLabel("Password", { exact: true }).fill(ADMIN.password);
    await page.getByRole("button", { name: /^Log in$/ }).first().click();
    await page.waitForURL((u) => u.pathname.startsWith("/admin"), { timeout: 40000 });
    await page.getByRole("link", { name: "Collections" }).first().click();
    await page.waitForURL("**/admin/collections", { timeout: 20000 });
    await page.getByRole("heading", { name: "Collections", exact: true }).waitFor({ timeout: 30000 });
    await page.waitForSelector("tbody tr", { timeout: 30000 });
    const n = await page.locator("tbody tr").count();
    if (n !== 7) throw new Error("rows: " + n);
    await page.screenshot({ path: `${shots}/collections-admin.png`, fullPage: true });
  });
  await step("an empty form is refused with messages next to the fields", async () => {
    await page.getByRole("button", { name: "Add a collection" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Add the collection" }).click();
    await dialog.getByText("Give the collection a name.").waitFor({ timeout: 15000 });
    await dialog.getByText("Add a line or two about it.").waitFor({ timeout: 5000 });
    await dialog.getByText("Add at least one toy.").waitFor({ timeout: 5000 });
  });
  await step("adding a collection and picking its toys by name", async () => {
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name", { exact: true }).fill("Eid Gift Guide");
    await dialog.getByText("Give the collection a name.").waitFor({ state: "detached", timeout: 5000 });
    await dialog.getByLabel("A line or two about it").fill("Small toys for an Eid pocket and big ones for the afternoon.");
    await dialog.getByLabel("A short story line").fill("A gift is the first line of a story.");
    await pick(dialog, "horizon", /Horizon Beechwood Rainbow/);
    await pick(dialog, "cloud", /Cloud Cotton Rattle/);
    await dialog.getByText("Horizon Beechwood Rainbow").first().waitFor({ timeout: 5000 });
    await dialog.screenshot({ path: `${shots}/collections-dialog.png` });
    await dialog.getByRole("button", { name: "Add the collection" }).click();
    await page.getByText("“Eid Gift Guide” was added.").waitFor({ timeout: 20000 });
    await row("Eid Gift Guide").getByText("Yours").waitFor({ timeout: 5000 });
    if ((await page.locator("tbody tr").count()) !== 8) throw new Error("8 rows expected");
  });
  await step("the shop shows it with the toys that were picked", async () => {
    const idx = await html("/collections");
    if (!/href="\/collections\/eid-gift-guide"/.test(idx.text)) throw new Error("not on /collections");
    const own = await html("/collections/eid-gift-guide");
    if (own.status !== 200 || !/Small toys for an Eid pocket/.test(own.text)) throw new Error("page " + own.status);
    if (!/Horizon Beechwood Rainbow/.test(own.text) || !/Cloud Cotton Rattle/.test(own.text)) throw new Error("toys missing from the collection page");
  });
  await step("editing a shipped collection marks it Edited, and it can be put back", async () => {
    await page.getByRole("button", { name: "Edit The Builders" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name", { exact: true }).fill("The Makers");
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await page.getByText("“The Makers” is updated in the shop.").waitFor({ timeout: 20000 });
    await row("The Makers").getByText("Edited").waitFor({ timeout: 5000 });
    if (!/The Makers/.test((await html("/collections/the-builders")).text)) throw new Error("page not renamed");
    await page.getByRole("button", { name: "Put The Makers back to normal" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, put it back" }).click();
    await page.getByText("is back to how it came with the shop.").waitFor({ timeout: 20000 });
    await row("The Builders").waitFor({ timeout: 10000 });
    if (await row("The Builders").getByText("Edited").count()) throw new Error("still marked Edited");
  });
  await step("moving a collection up changes the order on the collections page", async () => {
    await page.getByRole("button", { name: "Move Eid Gift Guide up" }).click();
    await page.waitForTimeout(1200);
    const ids = (await collections()).map((c) => c.id);
    if (ids.indexOf("eid-gift-guide") !== ids.length - 2) throw new Error("order: " + ids.slice(-3).join(","));
  });
  await step("switching a collection off hides its page; switching it on brings it back", async () => {
    await page.getByRole("switch", { name: /Eid Gift Guide/ }).click({ force: true });
    await row("Eid Gift Guide").getByText("Hidden").waitFor({ timeout: 15000 });
    if ((await html("/collections/eid-gift-guide")).status !== 404) throw new Error("hidden page still there");
    await page.getByRole("switch", { name: /Eid Gift Guide/ }).click({ force: true });
    await row("Eid Gift Guide").getByText("Shown").waitFor({ timeout: 15000 });
    if ((await html("/collections/eid-gift-guide")).status !== 200) throw new Error("not back");
  });
  await step("deleting the collection the owner made removes it from the shop", async () => {
    await page.getByRole("button", { name: "Delete Eid Gift Guide" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, delete it" }).click();
    await page.getByText("“Eid Gift Guide” was deleted.").waitFor({ timeout: 20000 });
    if (await row("Eid Gift Guide").count()) throw new Error("row still there");
    if ((await html("/collections/eid-gift-guide")).status !== 404) throw new Error("page still there");
    if ((await collections()).length !== 7) throw new Error("count");
  });

  ok("no console errors", errs.length === 0, errs.slice(0, 5).join(" | "));
  await browser.close();
  console.log(results.every(Boolean) ? "ALL PASSED" : "SOME FAILED");
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error("CRASH", e); process.exit(2); });
