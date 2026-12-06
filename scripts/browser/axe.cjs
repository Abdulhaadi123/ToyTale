// axe-core accessibility audit on key pages. usage: node axe.cjs [routes,comma] [--mobile]
const { chromium } = require("./playwright.cjs");
const path = require("path");
(async () => {
  const BASE = process.env.BASE || "http://localhost:3100";
  const routes = (process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "/,/shop,/category/wooden-toys,/product/pastel-horizon-rainbow-arch,/collections,/cart,/checkout,/about,/world,/faq,/login").split(",");
  const mobile = process.argv.includes("--mobile");
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const r of routes) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); } catch {} });
    const page = await ctx.newPage();
    await page.goto(BASE + r, { waitUntil: "load" });
    await page.waitForTimeout(3200);
    await page.addScriptTag({ path: require("./axe-path.cjs") });
    const res = await page.evaluate(async () => {
      const out = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] }, resultTypes: ["violations"] });
      return out.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, sample: v.nodes.slice(0, 2).map((n) => (n.target || []).join(" ") + " :: " + (n.failureSummary || "").split("\n")[1]?.slice(0, 120)) }));
    });
    console.log(`${r}${mobile ? " (mobile)" : ""}: ${res.length ? res.length + " rule(s) failing" : "no violations"}`);
    res.forEach((v) => console.log(`   [${v.impact}] ${v.id} x${v.n} - ${v.help}\n        ${v.sample.join("\n        ")}`));
    await ctx.close();
  }
  await browser.close();
})();
