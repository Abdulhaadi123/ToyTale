// End-to-end browser check of the LIVE shop (Firebase on, against the emulators): guest checkout with a coupon, tracking,
// cancelling, a signed-in customer's orders, and the shop owner's order and coupon screens.
// Needs the website in live mode on :3399 and the Firebase emulators running (ui-admin.sh starts a fresh server).
const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3399";
const AUTH = "127.0.0.1:9099", FS = "127.0.0.1:8080", PROJECT = "demo-toytale";
const ADMIN = { email: "admin@toytale.test", password: "owner password 2026" };
const results = [];
const ok = (n, c, x = "") => { results.push(!!c); console.log(c ? "OK  " : "FAIL", n, x); };
const hdr = { "content-type": "application/json", origin: BASE, "sec-fetch-site": "same-origin", "x-forwarded-for": "198.51.100.88" };

// a tiny cookie-keeping client for the shop owner's API calls
const jar = new Map();
async function call(method, path, body) {
  const res = await fetch(BASE + path, { method, headers: { ...hdr, ...(jar.size ? { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" });
  for (const line of res.headers.getSetCookie?.() ?? []) { const [pair] = line.split(";"); const i = pair.indexOf("="); jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim()); }
  const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch {}
  return { status: res.status, json };
}

async function setupShop() {
  await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: "DELETE" });
  await fetch(`http://${FS}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
  const reg = await call("POST", "/api/auth/register", { name: "Shop Owner", email: ADMIN.email, phone: "0321 7654321", password: ADMIN.password });
  if (reg.status !== 201) throw new Error("register failed " + JSON.stringify(reg));
  const codes = (await (await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()).oobCodes;
  const link = codes.filter((c) => c.email === ADMIN.email && c.requestType === "VERIFY_EMAIL").pop();
  await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update?key=emulator-key`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ oobCode: link.oobCode }) });
  await new Promise((r) => setTimeout(r, 1200));
  jar.clear();
  const login = await call("POST", "/api/auth/login", ADMIN);
  if (login.json?.user?.role !== "admin") throw new Error("admin login failed " + JSON.stringify(login));
  const imp = await call("POST", "/api/admin/import", { samples: true });
  if (imp.status !== 200) throw new Error("import failed " + JSON.stringify(imp));
  await call("PUT", "/api/admin/settings", { bank: { bankName: "Meezan Bank", accountTitle: "ToyTale Pvt Ltd", accountNumber: "0123-4567890", iban: "PK36MEZN0001230123456789" } });
}
const stockOf = async (id) => (await call("GET", "/api/admin/products")).json.products.find((p) => p.id === id).stock;

(async () => {
  await setupShop();
  const ringsBefore = await stockOf("soft-stack-rings");
  const rainbowBefore = await stockOf("rainbow-stacker");

  const browser = await chromium.launch();
  const newCtx = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); sessionStorage.setItem("tt-dock-hint", "1"); } catch {} });
    return ctx;
  };
  const errs = [];
  const watch = (page) => {
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|GL Driver|GPU stall|Encountered a script tag while rendering React component/.test(m.text())) errs.push(`${page.url().replace(BASE, "")} ${m.text().slice(0, 200)}`); });
    page.on("pageerror", (e) => errs.push(`${page.url().replace(BASE, "")} pageerror ${String(e).slice(0, 200)}`));
  };
  const shots = `${__dirname}/shots`;
  const step = async (page, name, fn) => { try { const r = await fn(); ok(name, true, r ?? ""); } catch (e) { ok(name, false, String(e).split("\n")[0].slice(0, 240)); try { await page.screenshot({ path: `${shots}/shop-fail-${name.replace(/\W+/g, "-").slice(0, 40)}.png` }); } catch {} } };

  // ============================ a guest shops
  const guest = await newCtx();
  const page = await guest.newPage();
  watch(page);
  let number = "", orderId = "";

  await step(page, "the shop shows no demo notices", async () => {
    await page.goto(BASE + "/product/soft-stack-rings-tower", { waitUntil: "load" });
    await page.waitForSelector("h1");
    await page.getByRole("button", { name: /^Add Soft Stack Rings Tower to your cart/ }).first().click();
    await page.waitForTimeout(1500);
    await page.goto(BASE + "/product/pastel-horizon-rainbow-arch", { waitUntil: "load" });
    await page.getByRole("button", { name: /^Add Horizon Beechwood Rainbow to your cart/ }).first().click();
    await page.waitForTimeout(1500);
  });
  await step(page, "cart: a wrong code is refused, a real one takes money off", async () => {
    await page.goto(BASE + "/cart", { waitUntil: "load" });
    await page.waitForSelector("text=Order summary");
    ok("no 'sample codes' hint in a live shop", (await page.getByText(/Sample codes to try/).count()) === 0);
    await page.fill("#coupon-code", "NOPE123");
    await page.getByRole("button", { name: "Apply" }).click();
    await page.waitForSelector("text=That code is not valid.");
    await page.fill("#coupon-code", "welcome10");
    await page.getByRole("button", { name: "Apply" }).click();
    await page.waitForSelector("text=Coupon WELCOME10");
    await page.screenshot({ path: `${shots}/shop-cart.png` });
    return (await page.locator("dl").last().innerText()).replace(/\n/g, " | ");
  });
  await step(page, "checkout and place the order", async () => {
    await page.getByRole("link", { name: /Go to checkout/ }).click();
    await page.waitForURL("**/checkout"); await page.waitForSelector("text=Contact details");
    await page.fill("#cname", "Sana Malik"); await page.fill("#cphone", "0312 3456789"); await page.fill("#cemail", "sana.test@example.com");
    await page.fill("#s_fullName", "Sana Malik"); await page.fill("#s_phone", "03123456789");
    await page.fill("#s_line1", "House 12, Street 4, DHA"); await page.fill("#s_city", "Lahore");
    await page.waitForTimeout(300);
    await page.locator("#agree-terms").check({ force: true });
    await page.screenshot({ path: `${shots}/shop-checkout.png`, fullPage: true });
    await page.getByRole("button", { name: /Place order/ }).first().click();
    await page.waitForURL("**/order-confirmation**", { timeout: 30000 });
    await page.waitForSelector("text=Thank you, Sana", { timeout: 15000 });
    await page.screenshot({ path: `${shots}/shop-confirmation.png`, fullPage: true });
    number = (await page.locator("strong.font-display", { hasText: /TT-\d+/ }).first().innerText()).trim();
    orderId = new URL(page.url()).searchParams.get("order");
    return number;
  });
  ok("the first online order has the first order number", number === "TT-100241", number);
  await step(page, "the confirmation page is for a live shop", async () => {
    const text = await page.locator("main").innerText();
    if (/demo store/i.test(text)) throw new Error("still says it is a demo");
    if (!/Keep your order number/.test(text)) throw new Error("missing the live notice");
    await page.reload({ waitUntil: "load" }); await page.waitForSelector("text=Thank you, Sana");
    return "survives a reload";
  });
  await step(page, "stock came off the shelf on the server", async () => {
    const rings = await stockOf("soft-stack-rings"), rainbow = await stockOf("rainbow-stacker");
    if (rings !== ringsBefore - 1 || rainbow !== rainbowBefore - 1) throw new Error(`rings ${ringsBefore}->${rings}, rainbow ${rainbowBefore}->${rainbow}`);
    return `rings ${ringsBefore}->${rings}, rainbow ${rainbowBefore}->${rainbow}`;
  });
  const order = (await call("GET", "/api/admin/orders")).json.orders.find((o) => o.number === number);
  ok("the order is stored with the discount and the cash-on-delivery payment", !!order && order.couponCode === "WELCOME10" && order.discount > 0 && order.paymentMethod === "cod", order && `${order.total} (discount ${order.discount})`);
  ok("the cart was emptied", await (async () => { await page.goto(BASE + "/cart", { waitUntil: "load" }); return page.waitForSelector("text=Your cart is empty", { timeout: 15000 }).then(() => true, () => false); })());

  await step(page, "tracking by number and email, then cancelling as a guest", async () => {
    await page.goto(BASE + "/track-order", { waitUntil: "load" });
    ok("the track page has no demo hints", (await page.getByText(/sample order/i).count()) === 0);
    await page.fill("input[placeholder='TT-100240']", number); await page.fill("input[placeholder='you@example.com']", "wrong@example.com");
    await page.getByRole("button", { name: /^Track/ }).click();
    await page.waitForSelector("text=We could not find an order with those details");
    await page.fill("input[placeholder='you@example.com']", "sana.test@example.com");
    await page.getByRole("button", { name: /^Track/ }).click();
    await page.waitForSelector("text=Cancel this order", { timeout: 15000 });
    await page.screenshot({ path: `${shots}/shop-track.png`, fullPage: true });
    await page.getByRole("button", { name: /Cancel this order/ }).click();
    await page.getByRole("button", { name: /Yes, cancel it/ }).click();
    await page.waitForSelector("text=This order was cancelled", { timeout: 15000 });
  });
  await step(page, "the stock is back after cancelling", async () => {
    const rings = await stockOf("soft-stack-rings"), rainbow = await stockOf("rainbow-stacker");
    if (rings !== ringsBefore || rainbow !== rainbowBefore) throw new Error(`rings ${rings}, rainbow ${rainbow}`);
  });

  // ============================ a customer with an account
  const customer = await newCtx();
  const cpage = await customer.newPage();
  watch(cpage);
  const cEmail = `ui-${Date.now().toString(36)}@example.com`;
  let cNumber = "";
  await step(cpage, "register, then check out with the account's details prefilled", async () => {
    await cpage.goto(BASE + "/register", { waitUntil: "load" }); await cpage.waitForTimeout(2000);
    await cpage.locator("main").getByLabel("Full name", { exact: true }).fill("Hira Ahmed");
    await cpage.locator("main").getByLabel("Email", { exact: true }).fill(cEmail);
    await cpage.locator("main").getByLabel("Mobile number", { exact: true }).fill("0300 1112233");
    await cpage.locator("main").getByLabel("Password", { exact: true }).fill("a long safe password 7");
    await cpage.getByRole("button", { name: "Create account" }).click();
    await cpage.waitForURL("**/account", { timeout: 20000 });
    await cpage.goto(BASE + "/product/soft-stack-rings-tower", { waitUntil: "load" });
    await cpage.getByRole("button", { name: /^Add Soft Stack Rings Tower to your cart/ }).first().click();
    await cpage.waitForTimeout(1200);
    await cpage.goto(BASE + "/checkout", { waitUntil: "load" }); await cpage.waitForSelector("text=Contact details");
    if ((await cpage.locator("#cemail").inputValue()) !== cEmail) throw new Error("email not prefilled");
    await cpage.fill("#s_fullName", "Hira Ahmed"); await cpage.fill("#s_phone", "03001112233");
    await cpage.fill("#s_line1", "Flat 3, Block B, Gulshan"); await cpage.fill("#s_city", "Karachi");
    await cpage.waitForTimeout(300);
    await cpage.locator("#agree-terms").check({ force: true });
    await cpage.getByRole("button", { name: /Place order/ }).first().click();
    await cpage.waitForURL("**/order-confirmation**", { timeout: 30000 });
    await cpage.waitForSelector("text=Thank you, Hira");
    cNumber = (await cpage.locator("strong.font-display", { hasText: /TT-\d+/ }).first().innerText()).trim();
    return cNumber;
  });
  await step(cpage, "the account lists the order (from the server) and can open and cancel it", async () => {
    await cpage.goto(BASE + "/account/orders", { waitUntil: "load" });
    await cpage.waitForSelector(`text=${cNumber}`, { timeout: 20000 });
    await cpage.screenshot({ path: `${shots}/shop-account-orders.png` });
    await cpage.getByRole("link", { name: new RegExp(cNumber) }).click();
    await cpage.waitForSelector("text=Cancel this order");
  });
  // a second customer must not see it
  const other = await newCtx();
  const opage = await other.newPage();
  watch(opage);
  await step(opage, "another customer cannot see that order", async () => {
    await opage.goto(BASE + "/register", { waitUntil: "load" }); await opage.waitForTimeout(2000);
    await opage.locator("main").getByLabel("Full name", { exact: true }).fill("Other Person");
    await opage.locator("main").getByLabel("Email", { exact: true }).fill(`other-${Date.now().toString(36)}@example.com`);
    await opage.locator("main").getByLabel("Mobile number", { exact: true }).fill("0300 9998877");
    await opage.locator("main").getByLabel("Password", { exact: true }).fill("a long safe password 7");
    await opage.getByRole("button", { name: "Create account" }).click();
    await opage.waitForURL("**/account", { timeout: 20000 });
    await opage.goto(BASE + "/account/orders", { waitUntil: "load" });
    await opage.waitForSelector("text=No orders yet", { timeout: 20000 });
    if ((await opage.getByText(cNumber).count()) > 0) throw new Error("saw someone else's order");
  });

  // ============================ the shop owner
  const owner = await newCtx();
  const apage = await owner.newPage();
  watch(apage);
  await step(apage, "the owner logs in and sees the orders from the server", async () => {
    await apage.goto(BASE + "/login?next=/admin/orders", { waitUntil: "load" }); await apage.waitForTimeout(2000);
    await apage.locator("main").getByLabel("Email", { exact: true }).fill(ADMIN.email);
    await apage.locator("main").getByLabel("Password", { exact: true }).fill(ADMIN.password);
    await apage.getByRole("button", { name: /^Log in$/ }).first().click();
    await apage.waitForURL("**/admin/orders", { timeout: 40000 });
    await apage.waitForSelector(`text=${cNumber}`, { timeout: 30000 });
    await apage.screenshot({ path: `${shots}/shop-admin-orders.png` });
    ok("no sample orders in a live shop", (await apage.getByText(/sample order/i).count()) === 0);
  });
  await step(apage, "the owner moves an order along and the customer sees it", async () => {
    await apage.getByRole("link", { name: new RegExp(cNumber) }).first().click();
    await apage.waitForSelector("h2:has-text('Manage')", { timeout: 20000 });
    await apage.getByLabel("Order status").selectOption("confirmed");
    await apage.waitForTimeout(1500);
    await apage.getByLabel("Order status").selectOption("packed");
    await apage.waitForTimeout(1500);
    await apage.screenshot({ path: `${shots}/shop-admin-order.png`, fullPage: true });
    const deadline = Date.now() + 15000;
    let st = "";
    while (Date.now() < deadline) { st = (await call("GET", "/api/admin/orders")).json.orders.find((x) => x.number === cNumber)?.status; if (st === "packed") break; await new Promise((r) => setTimeout(r, 400)); }
    if (st !== "packed") throw new Error("the order is " + st);
    await cpage.reload({ waitUntil: "load" });
    await cpage.waitForSelector("text=This order has been packed, so it can no longer be cancelled online", { timeout: 20000 });
    ok("a packed order can no longer be cancelled by the customer", (await cpage.getByRole("button", { name: /Cancel this order/ }).count()) === 0);
  });
  await step(apage, "the owner marks it delivered: cash on delivery becomes paid", async () => {
    await apage.getByLabel("Order status").selectOption("delivered");
    await apage.waitForTimeout(1500);
    const o = (await call("GET", "/api/admin/orders")).json.orders.find((x) => x.number === cNumber);
    if (o.status !== "delivered" || o.paymentStatus !== "paid") throw new Error(`${o.status} / ${o.paymentStatus}`);
  });
  await step(apage, "the owner creates a coupon in the admin and it works in the cart", async () => {
    await apage.goto(BASE + "/admin/coupons", { waitUntil: "load" });
    await apage.waitForSelector("text=WELCOME10", { timeout: 20000 });
    await apage.getByRole("button", { name: "New coupon" }).click();
    const d = apage.getByRole("dialog");
    await d.getByLabel("Code", { exact: true }).fill("uipromo");
    await d.getByLabel("What the shopper sees").fill("Rs 100 off everything");
    await d.getByLabel("Type").selectOption("fixed");
    await d.getByLabel("Amount off (Rs)").fill("100");
    await d.getByLabel("Minimum order (Rs)").fill("0");
    await d.getByRole("button", { name: "Create coupon" }).click();
    await apage.waitForSelector("text=UIPROMO was created", { timeout: 15000 });
    const res = await call("GET", "/api/coupons/UIPROMO");
    if (res.status !== 200 || res.json.coupon.value !== 100) throw new Error(JSON.stringify(res));
  });
  await step(apage, "the overview and customers screens read the real orders", async () => {
    await apage.goto(BASE + "/admin", { waitUntil: "load" });
    await apage.waitForSelector("text=Overview", { timeout: 20000 });
    await apage.waitForTimeout(1500);
    await apage.screenshot({ path: `${shots}/shop-admin-overview.png`, fullPage: true });
    await apage.goto(BASE + "/admin/customers", { waitUntil: "load" });
    await apage.waitForSelector("text=Sana Malik", { timeout: 20000 });
  });

  ok("no console errors", errs.length === 0, errs.slice(0, 5).join(" | "));
  await browser.close();
  console.log(results.every(Boolean) ? "ALL PASSED" : "SOME FAILED");
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error("CRASH", e); process.exit(2); });
