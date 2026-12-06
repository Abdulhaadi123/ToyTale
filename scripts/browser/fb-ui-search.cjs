// Browser check of search tracking (LIVE mode, against the Firebase emulators): visitors search, the owner sees what was
// searched and what found nothing, removes a word and clears the list.
const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3399";
const AUTH = "127.0.0.1:9099", FS = "127.0.0.1:8080", PROJECT = "demo-toytale";
const ADMIN = { email: "admin@toytale.test", password: "owner password 2026" };
const results = [];
const ok = (n, c, x = "") => { results.push(!!c); console.log(c ? "OK  " : "FAIL", n, x); };
const hdr = { "content-type": "application/json", origin: BASE, "sec-fetch-site": "same-origin", "x-forwarded-for": "198.51.100.77" };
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

(async () => {
  await setupShop();
  const browser = await chromium.launch();
  const newCtx = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); sessionStorage.setItem("tt-dock-hint", "1"); } catch {} });
    return ctx;
  };
  const errs = [];
  const watch = (page) => {
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|GL Driver|GPU stall|Encountered a script tag while rendering React component/.test(m.text())) errs.push(`${page.url().replace(BASE, "")} ${m.text().slice(0, 200)}`); });
    page.on("pageerror", (e) => errs.push(`${page.url().replace(BASE, "")} pageerror ${String(e).slice(0, 200)}`));
  };
  const shots = `${__dirname}/shots`;
  const step = async (page, name, fn) => { try { const r = await fn(); ok(name, true, r ?? ""); } catch (e) { ok(name, false, String(e).split("\n")[0].slice(0, 260)); try { await page.screenshot({ path: `${shots}/search-fail-${name.replace(/\W+/g, "-").slice(0, 40)}.png` }); } catch {} } };
  const login = async (page, email, password, next) => {
    await page.goto(BASE + "/login?next=" + next, { waitUntil: "load" }); await page.waitForTimeout(1800);
    await page.locator("main").getByLabel("Email", { exact: true }).fill(email);
    await page.locator("main").getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: /^Log in$/ }).first().click();
    await page.waitForURL((u) => u.pathname.startsWith(next), { timeout: 40000 });
  };
  const searches = async () => (await call("GET", "/api/admin/searches?days=0")).json;
  const row = (rep, term) => rep.rows.find((r) => r.term === term);

  // ============================ a visitor
  const visitor = await newCtx();
  const page = await visitor.newPage();
  watch(page);
  await step(page, "searching from the header counts the words", async () => {
    await page.goto(BASE + "/", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.getByRole("button", { name: /^Search toys$/ }).first().click();
    const box = page.getByPlaceholder(/Search toys/).first();
    await box.click(); await box.fill("puzzle");
    await page.waitForSelector("[role=listbox] [role=option]", { timeout: 8000 });
    await box.press("Enter");
    await page.waitForURL("**/search?q=puzzle**", { timeout: 8000 });
    await page.waitForSelector("article", { timeout: 15000 });
    await page.waitForTimeout(2000);
    const r = row(await searches(), "puzzle");
    if (!r || r.count !== 1 || r.noResults !== 0 || r.lastResults < 1) throw new Error("puzzle: " + JSON.stringify(r));
  });
  await step(page, "a search that finds nothing is flagged", async () => {
    await page.goto(BASE + "/search?q=zzzxqkv", { waitUntil: "load" });
    await page.waitForSelector("text=/no toys|nothing|couldn.t find|No results/i", { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(2200);
    const r = row(await searches(), "zzzxqkv");
    if (!r || r.count !== 1 || r.noResults !== 1 || r.lastResults !== 0) throw new Error("zzzxqkv: " + JSON.stringify(r));
  });
  await step(page, "picking a suggestion also counts the words typed", async () => {
    await page.goto(BASE + "/", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.getByRole("button", { name: /^Search toys$/ }).first().click();
    const box = page.getByPlaceholder(/Search toys/).first();
    await box.click(); await box.fill("rainbow");
    await page.waitForSelector("[role=listbox] [role=option]", { timeout: 8000 });
    await page.locator("[role=listbox] [role=option]").first().click();
    await page.waitForURL(/\/(product|category)\//, { timeout: 15000 });
    await page.waitForTimeout(2200);
    const r = row(await searches(), "rainbow");
    if (!r || r.count !== 1 || r.noResults !== 0) throw new Error("rainbow: " + JSON.stringify(r));
  });
  await step(page, "the same words in the same visit are not counted twice", async () => {
    await page.goto(BASE + "/search?q=puzzle", { waitUntil: "load" });
    await page.waitForSelector("article", { timeout: 15000 });
    await page.goto(BASE + "/search?q=Puzzle&sort=price-asc", { waitUntil: "load" });
    await page.waitForTimeout(2500);
    const r = row(await searches(), "puzzle");
    if (r.count !== 1) throw new Error("counted " + r.count + " times");
  });
  await step(page, "personal details typed into the search are not saved", async () => {
    await page.goto(BASE + "/search?q=" + encodeURIComponent("me@example.com"), { waitUntil: "load" });
    await page.waitForTimeout(2500);
    if ((await searches()).rows.some((r) => /example\.com/.test(r.term))) throw new Error("an email address was saved");
  });

  // ============================ the owner
  const owner = await newCtx();
  const apage = await owner.newPage();
  watch(apage);
  await step(apage, "the owner finds Searches in the menu and sees the words", async () => {
    await login(apage, ADMIN.email, ADMIN.password, "/admin");
    await apage.getByRole("link", { name: "Searches" }).first().click();
    await apage.waitForURL("**/admin/searches", { timeout: 20000 });
    await apage.getByRole("button", { name: "All time" }).or(apage.getByRole("tab", { name: "All time" })).first().click();
    for (const t of ["puzzle", "zzzxqkv", "rainbow"]) await apage.getByRole("cell", { name: t, exact: true }).waitFor({ timeout: 20000 });
    await apage.screenshot({ path: `${shots}/search-admin.png` });
  });
  await step(apage, "the Found nothing tab lists only the searches with no results", async () => {
    await apage.getByRole("tab", { name: /Found nothing/ }).click();
    await apage.getByRole("cell", { name: "zzzxqkv", exact: true }).waitFor({ timeout: 10000 });
    if ((await apage.getByRole("cell", { name: "puzzle", exact: true }).count()) !== 0) throw new Error("puzzle is listed as found nothing");
    await apage.screenshot({ path: `${shots}/search-admin-nothing.png` });
  });
  await step(apage, "the spreadsheet download is offered", async () => {
    const href = await apage.getByRole("link", { name: /Download spreadsheet/ }).getAttribute("href");
    if (!/format=csv/.test(href || "")) throw new Error("href " + href);
  });
  await step(apage, "removing one word takes it off the list", async () => {
    await apage.getByRole("button", { name: /Remove .zzzxqkv. from the list/ }).click();
    // wait for the row itself to go (a fixed pause is too short on a busy or freshly started server)
    await apage.getByRole("cell", { name: "zzzxqkv", exact: true }).waitFor({ state: "detached", timeout: 20000 });
    if (row(await searches(), "zzzxqkv")) throw new Error("still stored");
  });
  await step(apage, "clearing the list asks first, then empties it", async () => {
    await apage.getByRole("tab", { name: /Most searched/ }).click();
    await apage.getByRole("button", { name: "Clear the list" }).click();
    await apage.getByRole("dialog").getByRole("button", { name: "Keep it" }).click();
    if ((await searches()).rows.length === 0) throw new Error("cleared although the owner said keep it");
    await apage.getByRole("button", { name: "Clear the list" }).click();
    await apage.getByRole("dialog").getByRole("button", { name: "Yes, clear the list" }).click();
    await apage.waitForSelector("text=Nothing has been searched yet", { timeout: 15000 });
    if ((await searches()).rows.length !== 0) throw new Error("not cleared");
  });

  ok("no console errors", errs.length === 0, errs.slice(0, 5).join(" | "));
  await browser.close();
  console.log(results.every(Boolean) ? "ALL PASSED" : "SOME FAILED");
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error("CRASH", e); process.exit(2); });
