const { chromium } = require("./playwright.cjs");
const path = require("path");
const SP = path.dirname(__filename);
const ALL = ["/", "/shop", "/shop?age=1-3&sort=price-asc", "/category/stem-toys", "/category/wooden-toys", "/collections", "/collections/the-littles", "/product/pastel-horizon-rainbow-arch", "/product/soft-stack-rings-tower", "/product/solar-explorer-rover-kit", "/search?q=puzzle", "/cart", "/checkout", "/track-order", "/wishlist", "/compare", "/login", "/register", "/forgot-password", "/account", "/account/orders", "/about", "/story", "/characters", "/world", "/gallery", "/stories", "/stories/why-the-best-toys-do-less", "/faq", "/contact", "/shipping", "/returns", "/privacy", "/terms", "/admin", "/admin/orders", "/admin/products", "/admin/inventory", "/admin/categories", "/admin/customers", "/admin/coupons", "/admin/reviews", "/our-story", "/toys", "/toys/pastel-horizon-rainbow-arch", "/does-not-exist"];
const routes = process.argv[2] && process.argv[2] !== "all" ? process.argv[2].split(",") : ALL;
const W = +(process.argv[3] || 1440), H = +(process.argv[4] || 900);
const mobile = process.argv.includes("--mobile");
(async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: mobile, isMobile: mobile });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); } catch {} });
  let bad = 0;
  for (const r of routes) {
    const page = await ctx.newPage();
    const logs = [];
    page.on("console", (m) => { const t = m.type(); const x = m.text(); if ((t === "error" || t === "warning") && !/GL Driver|GPU stall|404 \(Not Found\)/.test(x)) logs.push(`[${t}] ${x.slice(0, 260)}`); });
    page.on("pageerror", (e) => logs.push(`[pageerror] ${String(e).slice(0, 300)}`));
    page.on("response", (resp) => { if (resp.status() >= 400 && !/_rsc=/.test(resp.url()) && !/does-not-exist/.test(resp.url())) logs.push(`[HTTP ${resp.status()}] ${resp.url().slice(0, 110)}`); });
    const resp = await page.goto("" + (process.env.BASE || "http://localhost:3100") + r, { waitUntil: "load", timeout: 60000 }).catch((e) => { logs.push("[goto] " + e.message); return null; });
    await page.waitForTimeout(2200);
    const info = await page.evaluate(() => {
      const imgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.src && !i.closest("[hidden]"));
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      return { title: document.title, h1: (document.querySelector("h1")?.textContent || "").slice(0, 50), broken: imgs.map((i) => i.currentSrc || i.src).slice(0, 3), overflow, docH: document.documentElement.scrollHeight };
    });
    const status = resp ? resp.status() : "?";
    const flag = logs.length || info.broken.length || info.overflow > 1;
    if (flag) bad++;
    console.log(`${flag ? "✗" : "✓"} ${r} [${status}] h=${info.docH} -> ${new URL(page.url()).pathname + new URL(page.url()).search} overflowX=${info.overflow} "${info.title}" h1="${info.h1}"`);
    info.broken.forEach((b) => console.log("   broken img:", b));
    logs.forEach((l) => console.log("   ", l));
    const name = r === "/" ? "home" : r.replace(/[^a-z0-9]+/gi, "_").slice(1);
    await page.screenshot({ path: `${SP}/shots/crawl${mobile ? "m" : ""}-${name}.png` });
    await page.close();
  }
  console.log(bad ? `\n${bad} route(s) with issues` : "\nAll routes clean");
  await browser.close();
})();
