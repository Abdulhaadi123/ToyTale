// Drag a product card onto the cart chest dock and check the cart count goes up; also a toy from the home page finale onto the big box.
const { chromium } = require("./playwright.cjs");
(async () => {
  const BASE = process.env.BASE || "http://localhost:3100";
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); sessionStorage.setItem("tt-dock-hint", "1"); } catch {} });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 300)));
  const ok = (name, cond, extra = "") => console.log(cond ? "OK  " : "FAIL", name, extra);
  const dockCount = async () => { const l = await page.locator('button[aria-label^="Open your cart"]').first().getAttribute("aria-label"); const m = l.match(/(\d+) item/); return m ? +m[1] : -1; };

  async function dragFirst(selector) {
    const el = page.locator(selector).first();
    await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
    const b = await el.boundingBox();
    const dock = await page.locator('button[aria-label^="Open your cart"]').first().boundingBox();
    const sx = b.x + b.width / 2, sy = b.y + b.height / 2, tx = dock.x + dock.width / 2, ty = dock.y + dock.height / 2;
    await page.mouse.move(sx, sy); await page.mouse.down();
    for (let i = 1; i <= 14; i++) { await page.mouse.move(sx + ((tx - sx) * i) / 14, sy + ((ty - sy) * i) / 14); await page.waitForTimeout(25); }
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${__dirname}/shots/drag-over.png` });
    await page.mouse.up(); await page.waitForTimeout(1100);
  }

  await page.goto(BASE + "/shop", { waitUntil: "load" }); await page.waitForTimeout(3500);
  const before = await dockCount();
  // first draggable card that is a simple product (no variants): find a toy-source
  const n = await page.locator("[data-toy-source]").count();
  console.log("draggable sources on /shop:", n);
  await dragFirst("[data-toy-source]");
  const after = await dockCount();
  ok("drag a card onto the chest adds it to the cart", after === before + 1, `${before} -> ${after}`);

  // the toys at the bottom of the home page ("Fill the toy box") can be dragged onto the chest too
  await page.goto(BASE + "/", { waitUntil: "load" }); await page.waitForTimeout(3500);
  await page.getByRole("heading", { name: /Fill the toy box/i }).scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
  const b2 = await dockCount();
  // while the big box is on screen it takes over from the dock, so this toy is dropped on the big box
  {
    const finale = "section:has(h2:has-text('Fill the toy box'))";
    await page.evaluate(() => window.scrollBy(0, 450)); await page.waitForTimeout(1200); // the toys and the big box both on screen
    const src = await page.locator(`${finale} [data-toy-source]`).first().boundingBox();
    const box = await page.locator(`${finale} div.mx-auto.mt-12`).first().boundingBox();
    const sx = src.x + src.width / 2, sy = src.y + src.height / 2, tx = box.x + box.width / 2, ty = box.y + box.height / 2;
    await page.mouse.move(sx, sy); await page.mouse.down();
    for (let i = 1; i <= 14; i++) { await page.mouse.move(sx + ((tx - sx) * i) / 14, sy + ((ty - sy) * i) / 14); await page.waitForTimeout(25); }
    await page.waitForTimeout(250); await page.mouse.up(); await page.waitForTimeout(1100);
  }
  const a2 = await dockCount();
  ok("drag a toy from the home page finale onto the chest", a2 === b2 + 1, `${b2} -> ${a2}`);
  console.log(errs.length ? errs.join("\n") : "no page errors");
  await browser.close();
})();
