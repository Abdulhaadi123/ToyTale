const { chromium } = require("./playwright.cjs");
(async () => {
  const BASE = process.env.BASE || "http://localhost:3100";
  const route = process.argv[2] || "/cart"; const mobile = process.argv.includes("--mobile");
  const browser = await chromium.launch();
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => {
    try { sessionStorage.setItem("tt-intro", "1"); } catch {}
    window.__shifts = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (e.hadRecentInput) continue; window.__shifts.push({ v: +e.value.toFixed(4), t: Math.round(e.startTime), src: (e.sources || []).map((s) => { const n = s.node; const d = n ? (n.nodeName + (n.id ? "#" + n.id : "") + "." + String(n.className || "").toString().slice(0, 50)) : "?"; return `${d} ${Math.round(s.previousRect.y)}→${Math.round(s.currentRect.y)} h${Math.round(s.previousRect.height)}→${Math.round(s.currentRect.height)}`; }) }); } }).observe({ type: "layout-shift", buffered: true });
  });
  const page = await ctx.newPage();
  await page.goto(BASE + route, { waitUntil: "load" });
  await page.waitForTimeout(4000);
  const sh = await page.evaluate(() => window.__shifts);
  console.log(route, "total", sh.reduce((a, b) => a + b.v, 0).toFixed(4));
  sh.forEach((s) => console.log(" ", s.t + "ms", s.v, s.src.join(" | ")));
  await browser.close();
})();
