// Finds text whose glyph box pokes outside an overflow:hidden/clip ancestor (e.g. a "y" descender cut off).
// usage: node clipaudit.cjs <w> <h> <routes,comma> [--mobile]
const { chromium } = require("./playwright.cjs");
(async () => {
  const [, , w = "1440", h = "900", routesArg, ...rest] = process.argv;
  const mobile = rest.includes("--mobile");
  const routes = (routesArg || "/").split(",");
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); } catch {} });
  const found = new Map();
  for (const route of routes) {
    const page = await ctx.newPage();
    await page.goto("http://localhost:3100" + route, { waitUntil: "load" });
    await page.waitForTimeout(1800);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    const step = Math.round(+h * 0.8);
    for (let y = 0; y < total; y += step) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(650);
      const hits = await page.evaluate(() => {
        const out = [];
        const vh = window.innerHeight;
        const els = document.querySelectorAll("h1,h2,h3,h4,p,span,a,button,li,dt,dd,div,strong,em,label,summary,td,th,figcaption");
        for (const el of els) {
          if (!el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true })) continue;
          const direct = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
          if (!direct.length) continue;
          const rng = document.createRange();
          let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
          for (const n of direct) { rng.selectNodeContents(n); for (const q of rng.getClientRects()) { if (q.width < 1) continue; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); } }
          if (!isFinite(l) || b < 0 || t > vh) continue;
          for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
            const cs = getComputedStyle(p);
            const clipY = cs.overflowY === "hidden" || cs.overflowY === "clip";
            if (!clipY) continue;
            const pr = p.getBoundingClientRect();
            const top = pr.top + p.clientTop, bottom = top + p.clientHeight;
            const dTop = top - t, dBot = b - bottom;
            // ignore things scrolled/translated out on purpose (fully outside the clip box)
            if (t >= bottom || b <= top) break;
            if (dTop > 1.5 || dBot > 1.5) {
              const fs = parseFloat(getComputedStyle(el).fontSize);
              out.push({ text: direct.map((n) => n.textContent.trim()).join(" ").slice(0, 46), tag: el.tagName.toLowerCase(), cls: (el.className?.toString?.() || "").slice(0, 70), clipTag: p.tagName.toLowerCase(), clipCls: (p.className?.toString?.() || "").slice(0, 60), cutTop: Math.round(dTop), cutBottom: Math.round(dBot), em: +(Math.max(dTop, dBot) / fs).toFixed(2), fs: Math.round(fs) });
              break;
            }
          }
        }
        return out;
      });
      for (const hh of hits) { const k = route + "|" + hh.text + "|" + hh.cls; if (!found.has(k)) found.set(k, { route, ...hh }); }
    }
    await page.close();
  }
  const list = [...found.values()].filter((x) => x.em >= 0.04);
  console.log(`CLIP AUDIT ${w}x${h}${mobile ? " mobile" : ""}: ${list.length} candidate(s)`);
  for (const x of list) console.log(`- ${x.route}  "${x.text}"  <${x.tag} class="${x.cls}"> inside <${x.clipTag} class="${x.clipCls}">  cutTop=${x.cutTop}px cutBottom=${x.cutBottom}px (${x.em}em of ${x.fs}px)`);
  await browser.close();
})();
