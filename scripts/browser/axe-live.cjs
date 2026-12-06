// axe-core accessibility audit of the LIVE-mode screens (Firebase on, against the emulators): the shop owner's admin screens
// (with data), the customer's account and checkout, tracking, and a product page with a real review.
// usage: BASE=http://localhost:3101 node axe-live.cjs [--mobile]
const { chromium } = require("./playwright.cjs");
const path = require("path");
const BASE = process.env.BASE || "http://localhost:3101";
const AUTH = "127.0.0.1:9099", FS = "127.0.0.1:8080", PROJECT = "demo-toytale";
const ADMIN = { email: "admin@toytale.test", password: "owner password 2026" };
const CUSTOMER = { name: "Axe Parent", email: "axe-parent@example.com", phone: "0300 7778899", password: "a long safe password 7" };
const hdr = { "content-type": "application/json", origin: BASE, "sec-fetch-site": "same-origin", "x-forwarded-for": "198.51.100.55" };
const jars = { admin: new Map(), customer: new Map() };
async function call(who, method, p, body) {
  const jar = jars[who];
  const res = await fetch(BASE + p, { method, headers: { ...hdr, ...(jar.size ? { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" });
  for (const line of res.headers.getSetCookie?.() ?? []) { const [pair] = line.split(";"); const i = pair.indexOf("="); jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim()); }
  const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch {}
  return { status: res.status, json };
}
const verify = async (email) => {
  const codes = (await (await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()).oobCodes;
  const link = codes.filter((c) => c.email === email && c.requestType === "VERIFY_EMAIL").pop();
  await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update?key=emulator-key`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ oobCode: link.oobCode }) });
};

(async () => {
  await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: "DELETE" });
  await fetch(`http://${FS}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
  await call("admin", "POST", "/api/auth/register", { name: "Shop Owner", email: ADMIN.email, phone: "0321 7654321", password: ADMIN.password });
  await verify(ADMIN.email);
  await new Promise((r) => setTimeout(r, 1200));
  jars.admin.clear();
  await call("admin", "POST", "/api/auth/login", ADMIN);
  await call("admin", "POST", "/api/admin/import", { samples: true });
  await call("admin", "PUT", "/api/admin/settings", { bank: { bankName: "Meezan Bank", accountTitle: "ToyTale Pvt Ltd", accountNumber: "0123-4567890", iban: "PK36MEZN0001230123456789" } });
  // a customer with an order, a review waiting, a message and a newsletter sign-up, so every admin screen has something to show
  await call("customer", "POST", "/api/auth/register", { ...CUSTOMER, newsletter: true });
  const placed = await call("customer", "POST", "/api/orders", {
    lines: [{ productId: "cloud-rattle-set", quantity: 2 }, { productId: "rainbow-stacker", quantity: 1 }], delivery: "standard", paymentMethod: "bank-transfer",
    customer: { name: CUSTOMER.name, email: CUSTOMER.email, phone: CUSTOMER.phone },
    shipping: { fullName: CUSTOMER.name, phone: CUSTOMER.phone, line1: "House 5, Street 2, Model Town", city: "Lahore", province: "Punjab" }, billingSameAsShipping: true, couponCode: "WELCOME10",
  });
  const order = placed.json.order;
  await call("customer", "POST", "/api/reviews", { productId: "rainbow-stacker", rating: 5, name: "Axe Parent", title: "Lovely", body: "A lovely rainbow that stacks well and looks beautiful on the shelf." });
  await call("admin", "POST", "/api/admin/coupons", { code: "AXE5", label: "5% off everything", type: "percent", value: 5, minSubtotal: 0, active: true });
  await fetch(BASE + "/api/contact", { method: "POST", headers: hdr, body: JSON.stringify({ name: "Axe Visitor", email: "visitor@example.com", topic: "Gift ideas", message: "Which toy suits a four year old who loves building?" }) });
  for (const [q, n] of [["puzzle", 4], ["stacking toys", 2], ["zzzxqkv", 1]]) await fetch(BASE + "/api/search/log", { method: "POST", headers: { ...hdr, "x-forwarded-for": "198.51.100.56" }, body: JSON.stringify({ q, results: q === "zzzxqkv" ? 0 : n }) });
  const reviews = (await call("admin", "GET", "/api/admin/reviews")).json.reviews;
  await call("admin", "PATCH", `/api/admin/reviews/${reviews[0].id}`, { status: "approved" });
  await call("customer", "POST", "/api/reviews", { productId: "cloud-rattle-set", rating: 4, name: "Axe Parent", title: "Waiting", body: "A nice rattle that my baby holds easily and chews happily." });

  const mobile = process.argv.includes("--mobile");
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const newCtx = async () => {
    const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); sessionStorage.setItem("tt-dock-hint", "1"); } catch {} });
    return ctx;
  };
  const login = async (page, who, next) => {
    await page.goto(BASE + "/login?next=" + next, { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.locator("main").getByLabel("Email", { exact: true }).fill(who.email);
    await page.locator("main").getByLabel("Password", { exact: true }).fill(who.password);
    await page.getByRole("button", { name: /^Log in$/ }).first().click();
    // wait until we have really left the login page (the glob "**/admin" would also match "/login?next=/admin")
    await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
    await page.waitForTimeout(800);
  };
  let failing = 0;
  const scan = async (page, label) => {
    await page.waitForTimeout(1800);
    if (/\/login/.test(page.url())) { console.log(`${label}: sent to the login page, not the real page`); failing++; return; }
    await page.addScriptTag({ path: require("./axe-path.cjs") });
    const res = await page.evaluate(async () => {
      const out = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] }, resultTypes: ["violations"] });
      return out.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, sample: v.nodes.slice(0, 2).map((n) => (n.target || []).join(" ")) }));
    });
    console.log(`${label}${mobile ? " (mobile)" : ""}: ${res.length ? res.length + " rule(s) failing" : "no violations"}`);
    res.forEach((v) => { failing++; console.log(`   [${v.impact}] ${v.id} x${v.n} - ${v.help}\n        ${v.sample.join("\n        ")}`); });
  };

  // ---- the owner
  const octx = await newCtx(); const o = await octx.newPage();
  await login(o, ADMIN, "/admin");
  for (const r of ["/admin", "/admin/orders", `/admin/orders/${order.id}`, "/admin/products", "/admin/inventory", "/admin/categories", "/admin/collections", "/admin/customers", "/admin/coupons", "/admin/reviews", "/admin/messages", "/admin/searches", "/admin/content", "/admin/settings"]) {
    await o.goto(BASE + r, { waitUntil: "load" });
    await o.waitForSelector("main h1", { timeout: 30000 }).catch(() => {});
    await scan(o, r);
  }
  // dialogs
  await o.goto(BASE + "/admin/products", { waitUntil: "load" });
  await o.waitForSelector("table tbody tr", { timeout: 30000 });
  await o.getByRole("button", { name: /^Edit / }).first().click();
  await o.waitForSelector("[role=dialog]");
  await scan(o, "/admin/products (edit dialog)");
  await o.keyboard.press("Escape");
  await o.goto(BASE + "/admin/coupons", { waitUntil: "load" });
  await o.getByRole("button", { name: "New coupon" }).click();
  await o.waitForSelector("[role=dialog]");
  await scan(o, "/admin/coupons (new coupon dialog)");
  await o.keyboard.press("Escape");
  await o.goto(BASE + "/admin/categories", { waitUntil: "load" });
  await o.getByRole("button", { name: "Add a category" }).click();
  await o.waitForSelector("[role=dialog]");
  await scan(o, "/admin/categories (add dialog)");
  await o.keyboard.press("Escape");
  await o.goto(BASE + "/admin/collections", { waitUntil: "load" });
  await o.getByRole("button", { name: "Add a collection" }).click();
  await o.waitForSelector("[role=dialog]");
  await scan(o, "/admin/collections (add dialog)");
  await octx.close();

  // ---- the customer
  const cctx = await newCtx(); const c = await cctx.newPage();
  await login(c, CUSTOMER, "/account");
  for (const r of ["/account", "/account/orders", `/account/orders/${order.id}`, "/account/addresses", "/account/settings", "/wishlist"]) {
    await c.goto(BASE + r, { waitUntil: "load" });
    await c.waitForSelector("main", { timeout: 30000 });
    await c.waitForTimeout(1500);
    await scan(c, r);
  }
  await c.goto(BASE + "/product/soft-stack-rings-tower", { waitUntil: "load" });
  await c.getByRole("button", { name: /^Add Soft Stack Rings Tower to your cart/ }).first().click();
  await c.waitForTimeout(1200);
  for (const r of ["/cart", "/checkout"]) { await c.goto(BASE + r, { waitUntil: "load" }); await c.waitForTimeout(1500); await scan(c, r); }
  await cctx.close();

  // ---- a visitor
  const vctx = await newCtx(); const v = await vctx.newPage();
  for (const r of ["/product/pastel-horizon-rainbow-arch", "/product/soft-stack-rings-tower", "/track-order", "/contact", "/shipping", "/returns", "/privacy", "/terms", "/faq", "/category/stem-toys", "/collections", "/collections/the-builders", "/search?q=puzzle", `/order-confirmation?order=${order.id}`]) {
    await v.goto(BASE + r, { waitUntil: "load" });
    await v.waitForSelector("main", { timeout: 30000 });
    await scan(v, r);
  }
  await vctx.close();
  await browser.close();
  console.log(failing ? `${failing} rule(s) failing in total` : "ALL CLEAN");
  process.exit(failing ? 1 : 0);
})().catch((e) => { console.error("CRASH", e); process.exit(2); });
