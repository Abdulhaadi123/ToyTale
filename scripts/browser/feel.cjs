// Checks the "feel": floating header hides/returns, smooth scroll, cursor, page-turn curtain, drag-to-cart, menu.
const { chromium } = require("./playwright.cjs");
(async () => {
  const BASE = process.env.BASE || "http://localhost:3200";
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); sessionStorage.setItem("tt-dock-hint", "1"); } catch {} });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error" && !/GL Driver|GPU stall|DevTools|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 300)));
  const ok = (name, cond, extra = "") => console.log(cond ? "OK  " : "FAIL", name, extra);

  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.waitForTimeout(3500);
  ok("lenis smooth scroll active", await page.evaluate(() => document.documentElement.classList.contains("lenis")));
  ok("custom cursor present", (await page.locator(".cursor-bead").count()) > 0);
  await page.mouse.move(400, 400); await page.mouse.move(700, 500, { steps: 6 });
  await page.waitForTimeout(400);
  const pos = await page.evaluate(() => { const el = document.querySelector(".cursor-bead"); if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; });
  ok("cursor follows pointer", !!pos && Math.abs(pos[0] - 700) < 60 && Math.abs(pos[1] - 500) < 60, JSON.stringify(pos));

  // header hide on scroll down, return on scroll up
  await page.mouse.wheel(0, 1500); await page.waitForTimeout(1500);
  const hidden = await page.locator("header").first().getAttribute("data-hidden");
  ok("header hides while scrolling down", hidden === "true", "data-hidden=" + hidden);
  await page.mouse.wheel(0, -500); await page.waitForTimeout(1500);
  const shown = await page.locator("header").first().getAttribute("data-hidden");
  ok("header returns on scroll up", shown === "false", "data-hidden=" + shown);

  // hero progress variable
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(800);

  // menu overlay
  await page.click("#menu-button"); await page.waitForTimeout(1200);
  ok("menu overlay opens", await page.locator("#site-menu").isVisible());
  await page.screenshot({ path: `${__dirname}/shots/feel-menu.png` });
  await page.keyboard.press("Escape"); await page.waitForTimeout(800);
  ok("menu closes on Escape", !(await page.locator("#site-menu").isVisible().catch(() => false)));

  // mega menu
  await page.getByRole("button", { name: /Categories/ }).first().click(); await page.waitForTimeout(700);
  await page.screenshot({ path: `${__dirname}/shots/feel-mega.png` });
  await page.keyboard.press("Escape"); await page.waitForTimeout(400);

  // page-turn curtain: click "Collections" in the header and watch the curtain
  const seen = { curtain: false };
  page.evaluate(() => { window.__ttSeen = false; const root = [...document.querySelectorAll("div")].find((d) => d.querySelector("[data-layer]")); const t = setInterval(() => { if (root && getComputedStyle(root).display !== "none") window.__ttSeen = true; }, 30); setTimeout(() => clearInterval(t), 4000); });
  await page.locator('header nav a[href="/collections"]').click();
  await page.waitForURL("**/collections", { timeout: 8000 });
  await page.waitForTimeout(1800);
  seen.curtain = await page.evaluate(() => window.__ttSeen);
  ok("page-turn curtain plays on navigation", seen.curtain);
  ok("landed on /collections", page.url().endsWith("/collections"));

  // drag a card onto the chest dock
  await page.goto(BASE + "/shop", { waitUntil: "load" }); await page.waitForTimeout(3000);
  const card = page.locator('[data-draggable], [data-drag-product]').first();
  const cardCount = await card.count();
  console.log("draggable elements found:", cardCount);
  const art = page.locator("ul li").filter({ has: page.getByRole("button", { name: /^Add / }) }).first();
  const box = await art.boundingBox();
  const dock = await page.locator('button[aria-label*="Toy box"], button[aria-label*="cart"], [data-dock]').first().boundingBox().catch(() => null);
  console.log("card box:", box && [Math.round(box.x), Math.round(box.y)], "dock box:", dock && [Math.round(dock.x), Math.round(dock.y)]);

  console.log(errs.length ? "CONSOLE ERRORS:\n" + errs.join("\n") : "no console errors");
  await browser.close();
})();
