const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3200";
const SP = __dirname;
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); sessionStorage.setItem("tt-dock-hint", "1"); } catch {} });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error" && !/GL Driver|GPU stall|DevTools|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 300)));
  const step = async (name, fn) => { try { const r = await fn(); console.log("OK  ", name, r ?? ""); } catch (e) { console.log("FAIL", name, String(e).split("\n")[0].slice(0, 260)); await page.screenshot({ path: `${SP}/shots/flow-fail-${name.replace(/\W+/g, "-")}.png` }).catch(() => {}); } };

  await step("open product", async () => { await page.goto(BASE + "/product/soft-stack-rings-tower", { waitUntil: "load", timeout: 90000 }); await page.waitForSelector("h1"); });
  await step("add to cart", async () => {
    await page.getByRole("button", { name: /^Add Soft Stack Rings Tower to your cart/ }).first().click();
    await page.waitForTimeout(1500);
    return await page.evaluate(() => localStorage.getItem("toytale-cart-v3")?.slice(0, 120));
  });
  await step("add second product (bigger)", async () => {
    await page.goto(BASE + "/product/pastel-horizon-rainbow-arch", { waitUntil: "load" });
    await page.getByRole("button", { name: /^Add Horizon Beechwood Rainbow to your cart/ }).first().click();
    await page.waitForTimeout(1500);
  });
  await step("cart page", async () => {
    await page.goto(BASE + "/cart", { waitUntil: "load" });
    await page.waitForSelector("text=Order summary");
    await page.fill("#coupon-code", "WELCOME10");
    await page.getByRole("button", { name: "Apply" }).click();
    await page.waitForSelector("text=Coupon WELCOME10");
    await page.screenshot({ path: `${SP}/shots/flow-cart.png` });
    return (await page.locator("dl").last().innerText()).replace(/\n/g, " | ");
  });
  await step("go to checkout", async () => { await page.getByRole("link", { name: /Go to checkout/ }).click(); await page.waitForURL("**/checkout"); await page.waitForSelector("text=Contact details"); });
  await step("validation errors", async () => { await page.getByRole("button", { name: /Place order/ }).first().click(); await page.waitForSelector("text=Please enter your name."); await page.screenshot({ path: `${SP}/shots/flow-checkout-errors.png` }); });
  await step("fill + place order (bank transfer)", async () => {
    await page.fill("#cname", "Sana Malik"); await page.fill("#cphone", "0312 3456789"); await page.fill("#cemail", "sana.test@example.com");
    await page.fill("#s_fullName", "Sana Malik"); await page.fill("#s_phone", "03123456789");
    await page.fill("#s_line1", "House 12, Street 4, DHA"); await page.fill("#s_city", "Lahore");
    await page.waitForTimeout(200);
    await page.getByLabel(/Bank transfer/).check({ force: true });
    await page.waitForSelector("text=Bank transfer details");
    await page.locator("#agree-terms").check({ force: true });
    await page.screenshot({ path: `${SP}/shots/flow-checkout-filled.png`, fullPage: true });
    await page.getByRole("button", { name: /Place order/ }).first().click();
    await page.waitForURL("**/order-confirmation**", { timeout: 15000 });
    await page.waitForSelector("text=Thank you, Sana");
    await page.screenshot({ path: `${SP}/shots/flow-confirmation.png`, fullPage: true });
    return await page.locator("strong", { hasText: /^TT-/ }).first().innerText();
  });
  let number = "";
  await step("read order number", async () => { number = (await page.locator("strong.font-display", { hasText: /TT-\d+/ }).first().innerText()).trim(); return number; });
  await step("track order", async () => {
    await page.goto(BASE + "/track-order", { waitUntil: "load" });
    await page.fill("input[placeholder='TT-100240']", number); await page.fill("input[placeholder='you@example.com']", "sana.test@example.com");
    await page.getByRole("button", { name: /^Track/ }).click();
    await page.waitForSelector("text=Order placed", { timeout: 8000 });
    await page.screenshot({ path: `${SP}/shots/flow-track.png`, fullPage: true });
  });
  await step("register", async () => {
    await page.goto(BASE + "/register", { waitUntil: "load" });
    await page.fill("input[autocomplete='name']", "Sana Malik"); await page.fill("input[type='email']", "sana.test@example.com"); await page.fill("input[type='tel']", "0312 3456789"); await page.fill("input[type='password']", "password123");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL("**/account", { timeout: 10000 });
    await page.waitForSelector("text=Hello, Sana");
    await page.screenshot({ path: `${SP}/shots/flow-account.png` });
  });
  await step("orders list + detail + cancel", async () => {
    await page.goto(BASE + "/account/orders", { waitUntil: "load" });
    await page.waitForSelector(`text=${number}`);
    await page.getByRole("link", { name: new RegExp(number) }).click();
    await page.waitForSelector("text=Cancel this order");
    await page.getByRole("button", { name: /Cancel this order/ }).click();
    await page.getByRole("button", { name: /Yes, cancel it/ }).click();
    await page.waitForSelector("text=This order was cancelled", { timeout: 8000 });
  });
  await step("cart empty + stock restored", async () => { await page.goto(BASE + "/cart", { waitUntil: "load" }); await page.waitForSelector("text=Your cart is empty"); });
  await step("wishlist", async () => {
    await page.goto(BASE + "/shop", { waitUntil: "load" });
    await page.waitForTimeout(2500);
    await page.getByRole("button", { name: /^Save .* to your wishlist/ }).first().click();
    await page.goto(BASE + "/wishlist", { waitUntil: "load" });
    await page.waitForSelector("text=saved toy");
  });
  console.log(errs.length ? "CONSOLE ERRORS:\n" + errs.join("\n") : "no console errors");
  await browser.close();
})();
