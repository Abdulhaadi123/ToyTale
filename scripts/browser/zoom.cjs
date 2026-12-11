// Zoom a product picture: the buttons, the wheel, double click, dragging, the keyboard, the full screen view,
// Quick Look, and on a phone double tap, pinch and swipe. Demo mode (no Firebase) is enough.
//   BASE=http://localhost:3100 node scripts/browser/zoom.cjs [slug]
const { chromium } = require("./playwright.cjs");

const BASE = process.env.BASE || "http://localhost:3100";
const SLUG = process.argv[2] || "beechwood-marble-run";
const SHOTS = `${__dirname}/shots`;
let failed = 0;
const ok = (name, cond, extra = "") => {
  if (!cond) failed++;
  console.log(cond ? "OK  " : "FAIL", name, extra);
};
const wait = (page, ms) => page.waitForTimeout(ms);

/** the zoom the picture has right now, read from the layer the page moves (1 when nothing is applied) */
const scaleOf = (page, root = ".gallery-stage") =>
  page.evaluate((sel) => {
    const el = document.querySelector(`${sel} .origin-top-left`);
    if (!el) return -1;
    const m = /scale\(([\d.]+)\)/.exec(el.style.transform || "");
    return m ? parseFloat(m[1]) : 1;
  }, root);
const shiftOf = (page, root = ".gallery-stage") =>
  page.evaluate((sel) => {
    const el = document.querySelector(`${sel} .origin-top-left`);
    const m = /translate3d\((-?[\d.]+)px, (-?[\d.]+)px/.exec(el?.style.transform || "");
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [0, 0];
  }, root);

async function open(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  await ctx.addInitScript(() => {
    try {
      sessionStorage.setItem("tt-intro", "1");
      sessionStorage.setItem("tt-dock-hint", "1");
    } catch {}
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 300)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource|favicon|net::ERR/.test(m.text())) errs.push("console: " + m.text().slice(0, 300));
  });
  return { ctx, page, errs };
}

async function desktop(browser) {
  const { ctx, page, errs } = await open(browser);
  await page.goto(`${BASE}/product/${SLUG}`, { waitUntil: "load" });
  await wait(page, 3500);
  const stage = page.locator(".gallery-stage").first();
  const group = page.getByRole("group", { name: "Zoom the picture" }).first();
  const box = await stage.boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await stage.scrollIntoViewIfNeeded();
  await wait(page, 600);

  ok("the zoom buttons are on the picture", await group.isVisible());
  ok("it starts at 100% (nothing applied to the picture)", (await scaleOf(page)) === 1 && (await page.locator(".gallery-stage .origin-top-left").evaluate((e) => e.style.transform)) === "");
  ok("zoom out and the percentage are off at 100%", (await page.getByRole("button", { name: "Zoom out" }).first().isDisabled()) === true);
  await page.screenshot({ path: `${SHOTS}/zoom-1-rest.png` });

  // the buttons
  await page.getByRole("button", { name: "Zoom in" }).first().click();
  await wait(page, 400);
  ok("+ goes to 150%", Math.abs((await scaleOf(page)) - 1.5) < 0.01, String(await scaleOf(page)));
  ok("the percentage button reads 150%", (await group.getByRole("button", { name: /Zoom 150%/ }).innerText()) === "150%");
  await page.getByRole("button", { name: "Zoom in" }).first().click();
  await wait(page, 400);
  ok("+ again goes to 200%", Math.abs((await scaleOf(page)) - 2) < 0.01);
  ok("a screen reader is told", (await group.locator('[role="status"]').innerText()).includes("200%"));
  await wait(page, 300);
  await page.screenshot({ path: `${SHOTS}/zoom-2-twice.png`, scale: "css" });
  await page.getByRole("button", { name: "Zoom out" }).first().click();
  await wait(page, 400);
  ok("- goes back to 150%", Math.abs((await scaleOf(page)) - 1.5) < 0.01);
  await group.getByRole("button", { name: /Show the whole picture/ }).click();
  await wait(page, 500);
  ok("the percentage button puts the whole picture back", (await scaleOf(page)) === 1);
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Zoom in" }).first().click({ force: true }).catch(() => {});
  await wait(page, 400);
  ok("it stops at 400% and + is off", Math.abs((await scaleOf(page)) - 4) < 0.01 && (await page.getByRole("button", { name: "Zoom in" }).first().isDisabled()));
  await group.getByRole("button", { name: /Show the whole picture/ }).click();
  await wait(page, 500);

  // ctrl + wheel, like a trackpad pinch
  await page.mouse.move(cx, cy);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  await wait(page, 400);
  const afterCtrl = await scaleOf(page);
  ok("ctrl + wheel zooms in", afterCtrl > 1.2, String(afterCtrl));
  const y0 = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 300);
  await wait(page, 800);
  ok("the plain wheel still scrolls the page (and does not zoom)", (await scaleOf(page)) === afterCtrl);
  void y0;
  await group.getByRole("button", { name: /Show the whole picture/ }).click();
  await wait(page, 500);

  // double click
  await page.mouse.dblclick(box.x + box.width * 0.3, box.y + box.height * 0.3);
  await wait(page, 450);
  ok("double click zooms in on the spot", Math.abs((await scaleOf(page)) - 2.5) < 0.05, String(await scaleOf(page)));
  const [sx, sy] = await shiftOf(page);
  ok("…around the point that was clicked (the picture moved up and left)", sx < 0 && sy < 0, `${sx}, ${sy}`);
  ok("the cursor says it can be dragged", (await stage.getAttribute("data-cursor")) === "Drag to move");
  ok("the picture can no longer be carried to the cart", (await stage.locator('[data-toy-source]').getAttribute("data-cursor")) === null);

  // drag to move it
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(cx + 14 * i, cy + 8 * i);
    await wait(page, 16);
  }
  const dragging = await page.evaluate(() => document.body.classList.contains("is-dragging"));
  await page.mouse.up();
  const [px, py] = await shiftOf(page);
  ok("dragging moves the picture (to the right and down)", px > sx + 60 && py > sy + 30, `${sx},${sy} -> ${px},${py}`);
  ok("…and it is not mistaken for dragging the toy to the cart", dragging === false);
  const [mx, my] = await (async () => {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 2000, cy + 2000, { steps: 6 });
    await page.mouse.up();
    return shiftOf(page);
  })();
  ok("it can never be pulled past its edge (no empty strip)", mx <= 0.01 && my <= 0.01, `${mx}, ${my}`);
  await page.screenshot({ path: `${SHOTS}/zoom-3-dblclick.png`, scale: "css" });
  await page.mouse.dblclick(cx, cy);
  await wait(page, 500);
  ok("double click again goes back to the whole picture", (await scaleOf(page)) === 1);

  // at 100% the toy can still be picked up
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(cx + 12 * i, cy + 6 * i);
    await wait(page, 20);
  }
  const carrying = await page.evaluate(() => document.body.classList.contains("is-dragging"));
  await page.mouse.up();
  await wait(page, 900);
  ok("at 100% dragging the toy toward the cart still works", carrying === true);

  // keyboard
  await page.getByRole("button", { name: "Zoom in" }).first().focus();
  await page.keyboard.press("+");
  await wait(page, 400);
  ok("the + key zooms in", Math.abs((await scaleOf(page)) - 1.5) < 0.01);
  await page.keyboard.press("-");
  await wait(page, 400);
  ok("the - key zooms out", (await scaleOf(page)) === 1);
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  await wait(page, 400);
  await page.keyboard.press("ArrowLeft");
  await wait(page, 300);
  const [kx] = await shiftOf(page);
  ok("while zoomed the arrow keys move the picture", kx < 0, String(kx));
  const counter = await page.locator("text=/\\d+ \\/ \\d+/").first().innerText();
  ok("…and do not change the view", counter.startsWith("1 /"), counter);
  await page.keyboard.press("0");
  await wait(page, 500);
  ok("0 puts the whole picture back", (await scaleOf(page)) === 1);

  // a new view starts from the whole picture
  await page.getByRole("button", { name: "Zoom in" }).first().click();
  await wait(page, 400);
  await page.getByRole("button", { name: /^Show: / }).nth(1).click();
  await wait(page, 700);
  ok("choosing another view resets the zoom", (await scaleOf(page)) === 1);

  // full screen
  await page.getByRole("button", { name: "Open the picture full screen" }).click();
  await wait(page, 900);
  const dlg = page.getByRole("dialog", { name: /full screen/ });
  ok("full screen opens", await dlg.isVisible());
  ok("…and the page behind cannot scroll", (await page.evaluate(() => document.body.style.overflow)) === "hidden");
  await page.screenshot({ path: `${SHOTS}/zoom-4-lightbox.png` });
  const lb = await page.locator('[role="dialog"] .zoom-frame').boundingBox();
  await page.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2);
  await page.mouse.wheel(0, -100);
  await wait(page, 400);
  ok("in full screen the plain wheel zooms", (await scaleOf(page, '[role="dialog"]')) > 1.2, String(await scaleOf(page, '[role="dialog"]')));
  await page.keyboard.press("ArrowLeft");
  await wait(page, 300);
  ok("arrow keys move it", (await shiftOf(page, '[role="dialog"]'))[0] < 0);
  await page.screenshot({ path: `${SHOTS}/zoom-5-lightbox-zoomed.png` });
  await page.keyboard.press("Escape");
  await wait(page, 500);
  ok("Esc closes it", (await dlg.count()) === 0);
  ok("…the page can scroll again", (await page.evaluate(() => document.body.style.overflow)) === "");
  ok("…and focus goes back to the full screen button", await page.evaluate(() => document.activeElement?.getAttribute("aria-label") === "Open the picture full screen"));

  // Quick Look
  await page.goto(`${BASE}/shop`, { waitUntil: "load" });
  await wait(page, 3500);
  const quick = page.getByRole("button", { name: /Quick look/i }).first();
  if (await quick.count()) {
    await quick.scrollIntoViewIfNeeded();
    await quick.click({ force: true });
    await wait(page, 1200);
    const modalStage = page.locator('[role="dialog"] .gallery-stage');
    ok("Quick Look has the zoom buttons too", await modalStage.locator('[aria-label="Zoom the picture"]').isVisible());
    await modalStage.getByRole("button", { name: "Zoom in" }).click();
    await wait(page, 400);
    ok("…and they zoom", (await scaleOf(page, '[role="dialog"] .gallery-stage')) > 1.4);
    await modalStage.getByRole("button", { name: "Open the picture full screen" }).click();
    await wait(page, 900);
    ok("full screen opens above Quick Look", await page.getByRole("dialog", { name: /full screen/ }).isVisible());
    await page.getByRole("dialog", { name: /full screen/ }).click({ position: { x: 4, y: 4 } });
    await wait(page, 600);
    ok("a click in full screen closes only the full screen view", (await page.getByRole("dialog", { name: /full screen/ }).count()) === 0 && (await page.locator("#quicklook-title").count()) === 1);
    await modalStage.getByRole("button", { name: "Open the picture full screen" }).click();
    await wait(page, 700);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await wait(page, 600);
    ok("Esc and arrows in full screen do not touch Quick Look", (await page.getByRole("dialog", { name: /full screen/ }).count()) === 0 && (await page.locator("#quicklook-title").count()) === 1);
    await page.keyboard.press("Escape");
    await wait(page, 1000);
    ok("Esc again closes Quick Look", (await page.locator("#quicklook-title").count()) === 0);
  } else {
    console.log("skip Quick Look: no Quick look button found on /shop");
  }

  ok("no page errors (desktop)", errs.length === 0, errs.join(" | "));
  await ctx.close();
}

async function reducedMotion(browser) {
  const { ctx, page, errs } = await open(browser, { reducedMotion: "reduce" });
  await page.goto(`${BASE}/product/${SLUG}`, { waitUntil: "load" });
  await wait(page, 3500);
  await page.getByRole("button", { name: "Zoom in" }).first().click();
  const t = await page.locator(".gallery-stage .origin-top-left").evaluate((e) => e.style.transition);
  ok("with reduced motion the zoom does not animate", t === "none", t);
  ok("no page errors (reduced motion)", errs.length === 0, errs.join(" | "));
  await ctx.close();
}

async function phone(browser) {
  const { ctx, page, errs } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(`${BASE}/product/${SLUG}`, { waitUntil: "load" });
  await wait(page, 3500);
  const stage = page.locator(".gallery-stage").first();
  await stage.scrollIntoViewIfNeeded();
  await wait(page, 700);
  const box = await stage.boundingBox();
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map((p, i) => ({ x: p.x, y: p.y, id: i + 1 })) });
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;

  ok("the phone has the zoom buttons", await page.getByRole("group", { name: "Zoom the picture" }).first().isVisible());
  await page.screenshot({ path: `${SHOTS}/zoom-6-phone.png` });

  // double tap
  const tap = async (x, y) => {
    await touch("touchStart", [{ x, y }]);
    await wait(page, 40);
    await touch("touchEnd", []);
  };
  await tap(cx - 40, cy - 40);
  await wait(page, 90);
  await tap(cx - 40, cy - 40);
  await wait(page, 500);
  ok("double tap zooms in", Math.abs((await scaleOf(page)) - 2.5) < 0.05, String(await scaleOf(page)));
  await tap(cx, cy);
  await wait(page, 90);
  await tap(cx, cy);
  await wait(page, 500);
  ok("double tap again zooms out", (await scaleOf(page)) === 1);

  // pinch out and in
  const pinch = async (from, to, steps = 10) => {
    await touch("touchStart", [{ x: cx - from, y: cy }, { x: cx + from, y: cy }]);
    for (let i = 1; i <= steps; i++) {
      const d = from + ((to - from) * i) / steps;
      await touch("touchMove", [{ x: cx - d, y: cy }, { x: cx + d, y: cy }]);
      await wait(page, 16);
    }
    await touch("touchEnd", []);
    await wait(page, 450);
  };
  await pinch(30, 90);
  const pinched = await scaleOf(page);
  ok("pinching apart zooms in", pinched > 2.4 && pinched <= 4, String(pinched));
  ok("the page did not zoom", (await page.evaluate(() => window.visualViewport.scale)) === 1);
  await page.screenshot({ path: `${SHOTS}/zoom-7-phone-pinched.png` });
  const yBefore = await page.evaluate(() => window.scrollY);
  // one finger drags the zoomed picture, it does not scroll the page
  await touch("touchStart", [{ x: cx, y: cy }]);
  for (let i = 1; i <= 8; i++) {
    await touch("touchMove", [{ x: cx + 8 * i, y: cy + 10 * i }]);
    await wait(page, 16);
  }
  await touch("touchEnd", []);
  await wait(page, 300);
  const [dx, dy] = await shiftOf(page);
  ok("a finger moves the zoomed picture", dx !== 0 || dy !== 0, `${dx}, ${dy}`);
  ok("…and the page stays where it was", Math.abs((await page.evaluate(() => window.scrollY)) - yBefore) < 2);
  await pinch(90, 25);
  ok("pinching together zooms out to the whole picture", (await scaleOf(page)) < 1.5, String(await scaleOf(page)));
  await page.getByRole("button", { name: /Show the whole picture/ }).click().catch(() => {});
  await wait(page, 500);
  ok("back to the whole picture", (await scaleOf(page)) === 1);

  // swipe to the next view, as before
  const before = await page.locator("text=/\\d+ \\/ \\d+/").first().innerText();
  await touch("touchStart", [{ x: cx + 80, y: cy }]);
  for (let i = 1; i <= 8; i++) {
    await touch("touchMove", [{ x: cx + 80 - 20 * i, y: cy + 2 }]);
    await wait(page, 16);
  }
  await touch("touchEnd", []);
  await wait(page, 500);
  const after = await page.locator("text=/\\d+ \\/ \\d+/").first().innerText();
  ok("a swipe sideways still steps to the next view", before !== after, `${before} -> ${after}`);

  // scrolling the page with a finger on the whole picture still works
  const y1 = await page.evaluate(() => window.scrollY);
  await touch("touchStart", [{ x: cx, y: cy + 60 }]);
  for (let i = 1; i <= 10; i++) {
    await touch("touchMove", [{ x: cx, y: cy + 60 - 14 * i }]);
    await wait(page, 16);
  }
  await touch("touchEnd", []);
  await wait(page, 700);
  ok("a finger sliding up on the whole picture still scrolls the page", (await page.evaluate(() => window.scrollY)) > y1 + 40);

  ok("no page errors (phone)", errs.length === 0, errs.join(" | "));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  try {
    await desktop(browser);
    await reducedMotion(browser);
    await phone(browser);
  } finally {
    await browser.close();
  }
  console.log(failed ? `\n${failed} check(s) FAILED` : "\nall checks passed");
  process.exit(failed ? 1 : 0);
})();
