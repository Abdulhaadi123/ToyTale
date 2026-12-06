// Browser check of the LIVE community features: reviews (write, approve, show), newsletter, contact messages,
// a signed-in wishlist that follows the account, and removing the sample content. Against the Firebase emulators.
const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3399";
const AUTH = "127.0.0.1:9099", FS = "127.0.0.1:8080", PROJECT = "demo-toytale";
const ADMIN = { email: "admin@toytale.test", password: "owner password 2026" };
const results = [];
const ok = (n, c, x = "") => { results.push(!!c); console.log(c ? "OK  " : "FAIL", n, x); };
const hdr = { "content-type": "application/json", origin: BASE, "sec-fetch-site": "same-origin", "x-forwarded-for": "198.51.100.99" };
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
  await call("POST", "/api/auth/register", { name: "Shop Owner", email: ADMIN.email, phone: "0321 7654321", password: ADMIN.password });
  const codes = (await (await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()).oobCodes;
  const link = codes.filter((c) => c.email === ADMIN.email && c.requestType === "VERIFY_EMAIL").pop();
  await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update?key=emulator-key`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ oobCode: link.oobCode }) });
  await new Promise((r) => setTimeout(r, 1200));
  jar.clear();
  const login = await call("POST", "/api/auth/login", ADMIN);
  if (login.json?.user?.role !== "admin") throw new Error("admin login failed");
  const imp = await call("POST", "/api/admin/import", { samples: true });
  if (imp.status !== 200) throw new Error("import failed");
}

(async () => {
  await setupShop();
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
  const step = async (page, name, fn) => { try { const r = await fn(); ok(name, true, r ?? ""); } catch (e) { ok(name, false, String(e).split("\n")[0].slice(0, 240)); try { await page.screenshot({ path: `${shots}/community-fail-${name.replace(/\W+/g, "-").slice(0, 40)}.png` }); } catch {} } };
  const login = async (page, email, password, next) => {
    await page.goto(BASE + "/login?next=" + next, { waitUntil: "load" }); await page.waitForTimeout(1800);
    await page.locator("main").getByLabel("Email", { exact: true }).fill(email);
    await page.locator("main").getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: /^Log in$/ }).first().click();
    await page.waitForURL("**" + next, { timeout: 40000 });
  };

  // ============================ a visitor
  const visitor = await newCtx();
  const page = await visitor.newPage();
  watch(page);
  await step(page, "a product page with sample content labels its reviews as samples", async () => {
    await page.goto(BASE + "/product/pastel-horizon-rainbow-arch", { waitUntil: "load" });
    await page.waitForSelector("#reviews");
    if ((await page.getByText("Sample review").count()) === 0) throw new Error("no sample label");
  });
  await step(page, "writing a review", async () => {
    await page.locator("#reviews").scrollIntoViewIfNeeded();
    await page.getByRole("radio", { name: "5 stars" }).click();
    await page.getByPlaceholder("Your name").fill("Amna Tariq");
    await page.getByPlaceholder("Title (optional)").fill("Stacks beautifully");
    await page.locator("#rv-body").fill("My daughter stacks it every morning and it has survived two toddlers.");
    await page.getByRole("button", { name: "Submit review" }).click();
    await page.waitForSelector("text=will appear here once we have had a look at it", { timeout: 15000 });
    await page.screenshot({ path: `${shots}/community-review-sent.png` });
  });
  await step(page, "the newsletter sign-up in the footer", async () => {
    await page.locator("#newsletter-email").fill("reader@example.com");
    await page.getByRole("button", { name: "Join the list" }).click();
    await page.waitForSelector("text=You’re on the list", { timeout: 15000 }).catch(() => page.waitForSelector("text=on the list", { timeout: 5000 }));
    if ((await page.getByText(/Demo only/).count()) > 0) throw new Error("still says demo");
  });
  await step(page, "the contact form reaches the shop", async () => {
    await page.goto(BASE + "/contact", { waitUntil: "load" });
    await page.waitForSelector("form");
    await page.getByLabel("Your name").fill("Hina Raza").catch(async () => page.getByLabel(/name/i).first().fill("Hina Raza"));
    await page.getByLabel(/email/i).first().fill("hina@example.com");
    await page.locator("select").first().selectOption({ label: "Gift ideas" }).catch(() => {});
    await page.locator("textarea").first().fill("Which toy would suit a four year old who loves building?");
    await page.getByRole("button", { name: /send/i }).first().click();
    await page.waitForTimeout(2500);
    const sent = await call("GET", "/api/admin/messages");
    if (!sent.json.messages.some((m) => m.email === "hina@example.com")) throw new Error("not stored: " + JSON.stringify(sent.json).slice(0, 200));
  });

  // ============================ the wishlist follows a customer's account
  const cEmail = `wish-${Date.now().toString(36)}@example.com`;
  const mobile = await newCtx();
  const wpage = await mobile.newPage();
  watch(wpage);
  await step(wpage, "register, save a toy to the wishlist", async () => {
    await wpage.goto(BASE + "/register", { waitUntil: "load" }); await wpage.waitForTimeout(1800);
    await wpage.locator("main").getByLabel("Full name", { exact: true }).fill("Wishful Parent");
    await wpage.locator("main").getByLabel("Email", { exact: true }).fill(cEmail);
    await wpage.locator("main").getByLabel("Mobile number", { exact: true }).fill("0300 5556677");
    await wpage.locator("main").getByLabel("Password", { exact: true }).fill("a long safe password 7");
    await wpage.getByRole("button", { name: "Create account" }).click();
    await wpage.waitForURL("**/account", { timeout: 25000 });
    await wpage.goto(BASE + "/product/pastel-horizon-rainbow-arch", { waitUntil: "load" });
    await wpage.waitForTimeout(1500);
    await wpage.getByRole("button", { name: /Save .* to your wishlist|Add .* to wishlist|wishlist/i }).first().click();
    await wpage.waitForTimeout(2500);
  });
  await step(wpage, "the saved list is stored with the account", async () => {
    const r = await call("GET", "/api/admin/customers");
    const mine = r.json.customers.find((c) => c.email === cEmail);
    if (!mine) throw new Error("account missing in the admin list");
    // wait until the list has really reached the database before the second device logs in (a fixed pause is too short on a busy machine)
    const deadline = Date.now() + 20000;
    let stored = false;
    while (Date.now() < deadline && !stored) {
      const doc = await fetch(`http://${FS}/v1/projects/${PROJECT}/databases/(default)/documents/users/${mine.id}`, { headers: { authorization: "Bearer owner" } });
      stored = doc.ok && /rainbow-stacker/.test(await doc.text());
      if (!stored) await new Promise((r) => setTimeout(r, 400));
    }
    if (!stored) throw new Error("the wishlist never reached the account");
  });
  const other = await newCtx();
  const opage = await other.newPage();
  watch(opage);
  await step(opage, "the wishlist is there when logging in on another device", async () => {
    await login(opage, cEmail, "a long safe password 7", "/account");
    await opage.goto(BASE + "/wishlist", { waitUntil: "load" });
    await opage.waitForSelector("text=Horizon Beechwood Rainbow", { timeout: 20000 });
  });

  // ============================ the owner
  const owner = await newCtx();
  const apage = await owner.newPage();
  watch(apage);
  await step(apage, "the owner sees the waiting review and approves it", async () => {
    await login(apage, ADMIN.email, ADMIN.password, "/admin/reviews");
    await apage.waitForSelector("text=Stacks beautifully", { timeout: 30000 });
    await apage.screenshot({ path: `${shots}/community-admin-reviews.png` });
    await apage.getByRole("button", { name: "Approve" }).first().click();
    const deadline = Date.now() + 20000;
    let state = "";
    while (Date.now() < deadline) { state = (await call("GET", "/api/admin/reviews")).json.reviews.find((r) => r.title === "Stacks beautifully")?.status; if (state === "approved") break; await new Promise((r) => setTimeout(r, 400)); }
    if (state !== "approved") throw new Error("the review is " + state);
  });
  await step(page, "the approved review shows on the product page with the new rating", async () => {
    await page.goto(BASE + "/product/pastel-horizon-rainbow-arch", { waitUntil: "load" });
    await page.waitForSelector("text=Stacks beautifully", { timeout: 20000 });
    const text = await page.locator("#reviews").innerText();
    if (!/5\.0/.test(text) || !/1 review\b/.test(text)) throw new Error("rating not updated: " + text.slice(0, 160).replace(/\n/g, " | "));
    if (/Sample review/.test(text)) throw new Error("still shows sample reviews");
    await page.screenshot({ path: `${shots}/community-product-reviews.png`, fullPage: false });
  });
  await step(apage, "messages and the newsletter list are in the admin", async () => {
    await apage.goto(BASE + "/admin/messages", { waitUntil: "load" });
    await apage.waitForSelector("text=Which toy would suit a four year old", { timeout: 20000 });
    await apage.screenshot({ path: `${shots}/community-admin-messages.png` });
    await apage.goto(BASE + "/admin/customers", { waitUntil: "load" });
    await apage.waitForSelector("text=reader@example.com", { timeout: 20000 });
    await apage.waitForSelector("text=Wishful Parent", { timeout: 20000 });
    await apage.screenshot({ path: `${shots}/community-admin-customers.png`, fullPage: true });
  });
  await step(apage, "removing the sample content takes the made-up testimonials off the home page", async () => {
    await page.goto(BASE + "/", { waitUntil: "load" });
    if ((await page.getByText("Played with, and loved").count()) === 0) throw new Error("no testimonials to start with");
    await apage.goto(BASE + "/admin/settings", { waitUntil: "load" });
    await apage.getByRole("button", { name: "Remove the sample content" }).click();
    await apage.getByRole("dialog").getByRole("button", { name: "Yes, remove it" }).click();
    await apage.waitForSelector("text=The made-up ratings were taken off", { timeout: 20000 });
    await page.goto(BASE + "/", { waitUntil: "load" });
    if ((await page.getByText("Played with, and loved").count()) > 0) throw new Error("testimonials still there");
    await page.goto(BASE + "/product/sensory-cube", { waitUntil: "load" }).catch(() => {});
    const cat = await (await fetch(BASE + "/api/catalog")).json();
    const cube = cat.products.find((p) => p.id === "sensory-cube");
    if (cube.rating !== 0 || cube.reviewCount !== 0) throw new Error("ratings remain: " + cube.rating);
    const rainbow = cat.products.find((p) => p.id === "rainbow-stacker");
    if (rainbow.rating !== 5 || rainbow.reviewCount !== 1) throw new Error("real rating lost");
  });

  ok("no console errors", errs.length === 0, errs.slice(0, 5).join(" | "));
  await browser.close();
  console.log(results.every(Boolean) ? "ALL PASSED" : "SOME FAILED");
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error("CRASH", e); process.exit(2); });
