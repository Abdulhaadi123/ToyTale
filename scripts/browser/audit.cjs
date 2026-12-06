// Layout audit: scroll a route in steps and report (a) text-vs-text overlaps, (b) text clipped by its own box,
// (c) elements poking past the viewport sides, (d) tight gaps between stacked text blocks.
// usage: node audit.cjs <route> [width] [height] [--mobile]
const { chromium } = require("./playwright.cjs");
const route = process.argv[2] || "/";
const W = +(process.argv[3] || 1440), H = +(process.argv[4] || 900);
const mobile = process.argv.includes("--mobile");
const base = process.env.BASE || "http://localhost:3100";
(async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: mobile, isMobile: mobile });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); } catch {} });
  const page = await ctx.newPage();
  await page.goto(base + route, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(2200);
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const issues = new Map();
  const step = Math.round(H * 0.6);
  for (let y = 0; y < total; y += step) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(450);
    const found = await page.evaluate(() => {
      const out = [];
      const TEXT = "h1,h2,h3,h4,h5,p,li,dt,dd,summary,label,figcaption,blockquote,td,th,a,button,span.eyebrow,[data-audit]";
      const vis = (el) => {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.05) return false;
        if (el.closest("[aria-hidden='true']")) return false;
        if (el.closest("header[class*='fixed'], .intro-loader, [class*='z-[9'], [role='dialog']")) return false;
        let p = el; while (p) { if (getComputedStyle(p).position === "fixed") return false; p = p.parentElement; }
        const r = el.getBoundingClientRect();
        return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight;
      };
      const hasOwnText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
      const els = [...document.querySelectorAll(TEXT)].filter((e) => vis(e) && hasOwnText(e));
      const rects = els.map((e) => ({ e, r: e.getBoundingClientRect() }));
      const label = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === "string" ? "." + e.className.split(/\s+/).filter(Boolean).slice(0, 2).join(".") : ""} "${e.textContent.trim().replace(/\s+/g, " ").slice(0, 36)}"`;
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
        const A = rects[i], B = rects[j];
        if (A.e.contains(B.e) || B.e.contains(A.e)) continue;
        const ix = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left);
        const iy = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
        if (ix > 6 && iy > 6) {
          const inter = ix * iy, minA = Math.min(A.r.width * A.r.height, B.r.width * B.r.height);
          if (inter / minA > 0.12) out.push({ kind: "overlap", a: label(A.e), b: label(B.e), px: `${Math.round(ix)}x${Math.round(iy)}` });
        }
      }
      for (const { e, r } of rects) {
        if (r.left < -2 || r.right > innerWidth + 2) out.push({ kind: "off-screen-x", a: label(e), px: `${Math.round(r.left)}..${Math.round(r.right)}` });
        const cs = getComputedStyle(e);
        if (e.scrollWidth > e.clientWidth + 3 && ["hidden", "clip"].includes(cs.overflowX) && cs.textOverflow !== "ellipsis") out.push({ kind: "clipped-x", a: label(e), px: `${e.scrollWidth}>${e.clientWidth}` });
      }
      // tight vertical gaps between text blocks that sit in the same column
      const blocks = rects.filter(({ e }) => /^(H[1-5]|P|LI|BLOCKQUOTE)$/.test(e.tagName)).sort((a, b) => a.r.top - b.r.top);
      for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
        const A = blocks[i], B = blocks[j];
        if (A.e.contains(B.e) || B.e.contains(A.e)) continue;
        const ox = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left);
        const gap = B.r.top - A.r.bottom;
        if (ox > 40 && gap >= 0 && gap < 6 && A.e.parentElement !== B.e.parentElement) out.push({ kind: "tight-gap", a: label(A.e), b: label(B.e), px: `${Math.round(gap)}px` });
      }
      return out;
    });
    for (const f of found) { const k = `${f.kind}|${f.a}|${f.b || ""}`; if (!issues.has(k)) issues.set(k, { ...f, y }); }
  }
  console.log(`# ${route} @${W}x${H}${mobile ? " mobile" : ""}  (doc height ${total})  issues: ${issues.size}`);
  for (const f of issues.values()) console.log(`  [${f.kind}] y≈${f.y}  ${f.a}${f.b ? "  ⟷  " + f.b : ""}  (${f.px})`);
  await browser.close();
})();
