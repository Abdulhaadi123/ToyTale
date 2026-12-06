// Storefront interaction checks: search autocomplete, filters + sorting, load more, compare, quick look, mobile filter sheet, mobile PDP bar.
const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3100";
const SP = __dirname;
(async () => {
  const browser = await chromium.launch();
  const errs = [];
  const mk = async (opts) => {
    const ctx = await browser.newContext(opts);
    await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); sessionStorage.setItem("tt-dock-hint", "1"); } catch {} });
    const page = await ctx.newPage();
    page.on("console", (m) => { if (m.type() === "error" && !/GL Driver|GPU stall|DevTools|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 260)); });
    page.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 260)));
    return page;
  };
  const step = async (page, name, fn) => { try { const r = await fn(); console.log("OK  ", name, r ?? ""); } catch (e) { console.log("FAIL", name, String(e).split("\n")[0].slice(0, 260)); await page.screenshot({ path: `${SP}/shots/flow3-fail-${name.replace(/\W+/g, "-")}.png` }).catch(() => {}); } };

  const page = await mk({ viewport: { width: 1360, height: 900 } });
  await step(page, "search autocomplete", async () => {
    await page.goto(BASE + "/", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.getByRole("button", { name: /^Search toys$/ }).first().click();
    const box = page.getByPlaceholder(/Search toys/).first();
    await box.click(); await box.fill("puz");
    await page.waitForSelector("[role=listbox] [role=option], [role=listbox] a", { timeout: 8000 });
    await page.screenshot({ path: `${SP}/shots/flow3-search.png` });
    const n = await page.locator("[role=listbox] [role=option], [role=listbox] a").count();
    await box.press("Enter");
    await page.waitForURL("**/search?q=puz**", { timeout: 8000 });
    await page.waitForSelector("text=toys for", { timeout: 5000 });
    return `${n} suggestions, search page ok`;
  });
  await step(page, "filters + sort via URL", async () => {
    await page.goto(BASE + "/shop?age=1-3&sort=price-asc", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.waitForSelector("article");
    const prices = await page.$$eval("article", (els) => els.slice(0, 8).map((a) => { const m = a.textContent.match(/Rs ([\d,]+)/); return m ? +m[1].replace(/,/g, "") : 0; }));
    const sorted = [...prices].sort((a, b) => a - b);
    const ok = JSON.stringify(prices) === JSON.stringify(sorted);
    await page.screenshot({ path: `${SP}/shots/flow3-filtered.png` });
    return `first prices ${prices.join(",")} ${ok ? "ascending" : "NOT ASCENDING"}`;
  });
  await step(page, "apply a filter + load more", async () => {
    await page.goto(BASE + "/shop", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.waitForSelector("article");
    const before = await page.locator("article").count();
    const more = page.getByRole("button", { name: /Load more|Show more/ });
    if (await more.count()) { await more.first().click(); await page.waitForTimeout(600); }
    const after = await page.locator("article").count();
    await page.waitForTimeout(1500);
    await page.locator("label").filter({ hasText: /^\s*STEM Toys/ }).first().click();
    await page.waitForTimeout(900);
    const url = page.url();
    if (!/category=stem-toys|cat=stem-toys/.test(url)) throw new Error("filter not in url: " + url);
    return `cards ${before} -> ${after} after load more; filter url ${url.replace(BASE, "")}`;
  });
  await step(page, "compare", async () => {
    await page.goto(BASE + "/shop", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.waitForSelector("article");
    const btns = page.getByRole("button", { name: /compare/i });
    await btns.nth(0).click({ force: true }); await btns.nth(1).click({ force: true });
    await page.waitForSelector("[aria-label='Compare products']");
    await page.goto(BASE + "/compare", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.waitForSelector("table");
    await page.screenshot({ path: `${SP}/shots/flow3-compare.png` });
  });
  await step(page, "quick look", async () => {
    await page.goto(BASE + "/shop", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.getByRole("button", { name: /^Quick look:/ }).first().click({ force: true });
    await page.waitForSelector("[aria-labelledby=quicklook-title]");
    await page.screenshot({ path: `${SP}/shots/flow3-quicklook.png` });
    await page.keyboard.press("Escape");
  });
  await step(page, "cart drawer", async () => {
    await page.getByRole("button", { name: /^Add .* to your cart/ }).first().click({ force: true });
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(900);
    await page.getByRole("button", { name: /Open (your )?cart/ }).first().click({ force: true });
    await page.waitForSelector("[aria-labelledby=cart-title]", { timeout: 5000 });
    await page.screenshot({ path: `${SP}/shots/flow3-drawer.png` });
  });

  const m = await mk({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await step(m, "mobile filter sheet", async () => {
    await m.goto(BASE + "/shop", { waitUntil: "load" }); await m.waitForTimeout(1500);
    await m.getByRole("button", { name: /Filters/ }).first().click();
    await m.waitForSelector("[role=dialog][aria-label=Filters]");
    await m.screenshot({ path: `${SP}/shots/flow3-m-filters.png` });
  });
  await step(m, "mobile menu", async () => {
    await m.goto(BASE + "/", { waitUntil: "load" }); await m.waitForTimeout(1500);
    await m.getByRole("button", { name: /open menu|menu/i }).first().click();
    await m.waitForTimeout(900);
    await m.screenshot({ path: `${SP}/shots/flow3-m-menu.png` });
  });
  await step(m, "mobile sticky buy bar", async () => {
    await m.goto(BASE + "/product/soft-stack-rings-tower", { waitUntil: "load" }); await m.waitForTimeout(1500);
    await m.evaluate(() => window.scrollTo(0, 1100)); await m.waitForTimeout(900);
    await m.screenshot({ path: `${SP}/shots/flow3-m-pdp.png` });
  });
  console.log(errs.length ? "CONSOLE ERRORS:\n" + [...new Set(errs)].join("\n") : "no console errors");
  await browser.close();
})();
