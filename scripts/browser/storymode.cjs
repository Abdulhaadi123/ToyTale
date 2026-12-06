const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3200";
(async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const errs = [];
  for (const [name, opts] of [["d", { viewport: { width: 1360, height: 900 } }], ["m", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }]]) {
    const ctx = await browser.newContext(opts);
    await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); sessionStorage.setItem("tt-dock-hint", "1"); } catch {} });
    const page = await ctx.newPage();
    page.on("console", (m) => { if (m.type() === "error" && !/GL Driver|GPU stall|DevTools|Failed to load resource/.test(m.text())) errs.push(`[${name}] ` + m.text().slice(0, 260)); });
    page.on("pageerror", (e) => errs.push(`[${name}] pageerror ` + String(e).slice(0, 260)));
    await page.goto(BASE + "/about", { waitUntil: "load" });
    await page.waitForTimeout(2500);
    await page.getByRole("button", { name: /Play story mode/ }).first().click();
    await page.waitForSelector("[role=dialog][aria-label*='story mode']", { timeout: 8000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${__dirname}/shots/storymode-${name}-0.png` });
    for (let i = 1; i <= 4; i++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(500); }
    await page.screenshot({ path: `${__dirname}/shots/storymode-${name}-4.png` });
    for (let i = 5; i <= 8; i++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(400); }
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${__dirname}/shots/storymode-${name}-8.png` });
    await page.keyboard.press("ArrowRight"); await page.waitForTimeout(500);
    await page.screenshot({ path: `${__dirname}/shots/storymode-${name}-9.png` });
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    const open = await page.locator("[role=dialog][aria-label*='story mode']").count();
    console.log(name, "closed after Esc:", open === 0);
    await ctx.close();
  }
  console.log(errs.length ? "ERRORS:\n" + errs.join("\n") : "no console errors");
  await browser.close();
})();
