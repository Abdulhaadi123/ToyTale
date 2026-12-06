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
  const step = async (name, fn) => { try { const r = await fn(); console.log("OK  ", name, r ?? ""); } catch (e) { console.log("FAIL", name, String(e).split("\n")[0].slice(0, 280)); await page.screenshot({ path: `${SP}/shots/flow2-fail-${name.replace(/\W+/g, "-")}.png` }).catch(() => {}); } };

  await step("overview", async () => { await page.goto(BASE + "/admin", { waitUntil: "load", timeout: 90000 }); await page.waitForSelector("text=Revenue, last 30 days"); await page.waitForTimeout(500); await page.screenshot({ path: `${SP}/shots/admin-overview.png` }); });
  await step("orders list + status", async () => {
    await page.goto(BASE + "/admin/orders", { waitUntil: "load" });
    await page.waitForSelector("table tbody tr");
    await page.screenshot({ path: `${SP}/shots/admin-orders.png` });
    await page.locator("table tbody tr td a").first().click();
    await page.waitForSelector("text=Manage");
    await page.getByLabel("Order status").selectOption("delivered");
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${SP}/shots/admin-order-detail.png`, fullPage: true });
    return await page.locator("section", { hasText: "Manage" }).first().innerText().then((t) => t.split("\n").slice(0, 3).join(" | "));
  });
  let slug = "";
  await step("add product", async () => {
    await page.goto(BASE + "/admin/products", { waitUntil: "load" });
    await page.getByRole("button", { name: "Add product" }).first().click();
    const d = page.getByRole("dialog");
    await d.getByLabel("Product name").fill("Test Wooden Rocket Kit");
    await d.getByLabel("Short tagline").fill("A kit made in the admin demo");
    await d.getByLabel("Price (PKR)", { exact: true }).fill("4200");
    await d.getByLabel(/^Sale price/).fill("3600");
    await d.getByLabel("Units in stock").fill("12");
    await d.getByLabel("Description").fill("A short description that is long enough to pass validation for the demo form.");
    await page.screenshot({ path: `${SP}/shots/admin-product-dialog.png` });
    await d.getByRole("button", { name: "Add product" }).click();
    await page.waitForSelector("text=Test Wooden Rocket Kit");
    slug = (await page.locator("a", { hasText: "Test Wooden Rocket Kit" }).first().getAttribute("href")) || "";
    return slug;
  });
  await step("new product on shop + PDP + cart", async () => {
    await page.goto(BASE + "/shop?q=Test+Wooden+Rocket", { waitUntil: "load" });
    await page.waitForSelector("article:has-text('Test Wooden Rocket Kit')");
    await page.goto(BASE + slug, { waitUntil: "load" });
    await page.waitForSelector("h1:has-text('Test Wooden Rocket Kit')");
    await page.getByRole("button", { name: /^Add Test Wooden Rocket Kit to your cart/ }).first().click();
    await page.waitForTimeout(1200);
    await page.goto(BASE + "/cart", { waitUntil: "load" });
    await page.waitForSelector("text=Test Wooden Rocket Kit");
    await page.screenshot({ path: `${SP}/shots/flow2-localcart.png` });
  });
  await step("edit built-in price", async () => {
    await page.goto(BASE + "/admin/products", { waitUntil: "load" });
    await page.getByPlaceholder("Search products").fill("Horizon");
    await page.getByRole("button", { name: "Edit Horizon Beechwood Rainbow" }).click();
    const d = page.getByRole("dialog");
    await d.getByLabel("Price (PKR)", { exact: true }).fill("10000");
    await d.getByRole("button", { name: "Save changes" }).click();
    await page.goto(BASE + "/product/pastel-horizon-rainbow-arch", { waitUntil: "load" });
    await page.waitForSelector("text=Rs 10,000");
  });
  await step("inventory sold out", async () => {
    await page.goto(BASE + "/admin/inventory", { waitUntil: "load" });
    await page.getByPlaceholder("Search products").fill("Horizon");
    const input = page.getByLabel("Units of Horizon Beechwood Rainbow in stock");
    await input.fill("0"); await input.press("Enter");
    await page.goto(BASE + "/product/pastel-horizon-rainbow-arch", { waitUntil: "load" });
    await page.waitForSelector("text=Sold out");
  });
  await step("coupon create + use", async () => {
    await page.goto(BASE + "/admin/coupons", { waitUntil: "load" });
    await page.getByRole("button", { name: "New coupon" }).click();
    const d = page.getByRole("dialog");
    await d.getByLabel("Code", { exact: true }).fill("TEST25");
    await d.getByLabel("What the shopper sees").fill("25% off everything");
    await d.getByLabel("Percent off").fill("25");
    await d.getByRole("button", { name: "Create coupon" }).click();
    await page.waitForSelector("td:has-text('TEST25')");
    await page.goto(BASE + "/cart", { waitUntil: "load" });
    await page.fill("#coupon-code", "TEST25"); await page.getByRole("button", { name: "Apply" }).click();
    await page.waitForSelector("text=Coupon TEST25");
  });
  await step("reviews approve", async () => {
    await page.goto(BASE + "/admin/reviews", { waitUntil: "load" });
    await page.waitForSelector("li:has-text('Waiting')");
    const before = await page.getByRole("tab", { name: /Waiting/ }).innerText();
    await page.getByRole("button", { name: /Approve/ }).first().click();
    await page.waitForTimeout(400);
    const after = await page.getByRole("tab", { name: /Waiting/ }).innerText();
    await page.screenshot({ path: `${SP}/shots/admin-reviews.png` });
    return `${before.replace(/\s+/g, " ")} -> ${after.replace(/\s+/g, " ")}`;
  });
  await step("customers/categories/inventory/coupons screens", async () => {
    for (const r of ["customers", "categories", "inventory", "coupons", "products"]) { await page.goto(BASE + "/admin/" + r, { waitUntil: "load" }); await page.waitForSelector("table"); await page.screenshot({ path: `${SP}/shots/admin-${r}.png` }); }
  });
  await step("hide category in menu", async () => {
    await page.goto(BASE + "/admin/categories", { waitUntil: "load" });
    await page.getByRole("switch", { name: /Science Kits/ }).uncheck({ force: true });
    await page.goto(BASE + "/shop", { waitUntil: "load" });
    await page.waitForTimeout(800);
    const n = await page.locator("aside >> text=Science Kits").count();
    return "Science Kits filter entries: " + n;
  });
  await step("reset demo data", async () => {
    await page.goto(BASE + "/admin", { waitUntil: "load" });
    await page.getByRole("button", { name: /Reset demo data/ }).first().click();
    await page.getByRole("button", { name: "Yes, reset everything" }).click();
    await page.waitForTimeout(500);
    await page.goto(BASE + "/product/pastel-horizon-rainbow-arch", { waitUntil: "load" });
    await page.waitForSelector("text=Rs 9,500");
  });
  console.log(errs.length ? "CONSOLE ERRORS:\n" + errs.join("\n") : "no console errors");
  await browser.close();
})();
