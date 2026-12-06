// End-to-end browser check of the LIVE admin (products, photo upload, inventory, categories, settings) against the emulators.
// Needs the website in live mode on :3399 (devlive.sh) and the Firebase emulators running.
const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3399";
const AUTH = "127.0.0.1:9099", FS = "127.0.0.1:8080", PROJECT = "demo-toytale";
const ADMIN = { email: "admin@toytale.test", password: "owner password 2026" };
const results = [];
const ok = (n, c, x = "") => { results.push(!!c); console.log(c ? "OK  " : "FAIL", n, x); };
const hdr = { "content-type": "application/json", origin: BASE, "sec-fetch-site": "same-origin", "x-forwarded-for": "198.51.100.77" };

async function createAdmin() {
  const reg = await fetch(`${BASE}/api/auth/register`, { method: "POST", headers: hdr, body: JSON.stringify({ name: "Shop Owner", email: ADMIN.email, phone: "0321 7654321", password: ADMIN.password }) });
  if (reg.status !== 201) throw new Error("register failed " + reg.status + " " + (await reg.text()));
  const codes = (await (await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()).oobCodes;
  const link = codes.filter((c) => c.email === ADMIN.email && c.requestType === "VERIFY_EMAIL").pop();
  await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update?key=emulator-key`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ oobCode: link.oobCode }) });
  await new Promise((r) => setTimeout(r, 1200));
}

(async () => {
  await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: "DELETE" });
  await fetch(`http://${FS}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
  await createAdmin();

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); } catch {} });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|GL Driver|GPU stall|Encountered a script tag while rendering React component/.test(m.text())) errs.push(page.url().replace(BASE, "") + " " + m.text().slice(0, 240)); });
  page.on("pageerror", (e) => errs.push("pageerror " + String(e).slice(0, 240)));
  const shots = `${__dirname}/shots`;
  const main = () => page.locator("main");
  const api = (path) => page.evaluate(async (p) => (await (await fetch(p, { cache: "no-store" })).json()), path);

  // --- log in as the shop owner
  await page.goto(BASE + "/login?next=/admin", { waitUntil: "load" }); await page.waitForTimeout(2200);
  await main().getByLabel("Email", { exact: true }).fill(ADMIN.email);
  await main().getByLabel("Password", { exact: true }).fill(ADMIN.password);
  await page.getByRole("button", { name: /^Log in$/ }).first().click();
  await page.waitForURL("**/admin", { timeout: 60000 });
  await page.waitForSelector("text=/Connected to Firebase/", { timeout: 60000 }).catch(() => {});
  ok("owner reaches the admin after logging in", /Overview|Connected to Firebase/.test(await page.locator("body").innerText()));
  ok("admin banner says it is connected", (await page.getByText(/Connected to Firebase\. Everything you change here/).count()) > 0);

  // --- products: import the starter toys
  await page.goto(BASE + "/admin/products", { waitUntil: "load" }); await page.waitForTimeout(2500);
  ok("before the import the page offers it", (await page.getByRole("button", { name: "Import the starter toys" }).count()) > 0);
  await page.screenshot({ path: `${shots}/fb-admin-products-empty.png` });
  await page.getByRole("button", { name: "Import the starter toys" }).click();
  await page.waitForSelector("text=/97 products/", { timeout: 20000 });
  ok("import brings in the 97 toys", true);
  ok("import confirmation is shown", (await page.getByText(/97 toys added/).count()) > 0);
  await page.screenshot({ path: `${shots}/fb-admin-products.png` });

  // --- edit a product's price
  await page.getByPlaceholder("Search by name or code").fill("Tactile Discovery Cube");
  await page.waitForTimeout(400);
  const editBtn = page.getByRole("button", { name: /^Edit Tactile Discovery Cube/ }).first();
  const rowName = (await editBtn.getAttribute("aria-label")).replace(/^Edit /, "");
  await editBtn.click();
  await page.waitForTimeout(500);
  const dlg = page.getByRole("dialog");
  ok("edit dialog opens with the product", (await dlg.getByLabel("Product name").inputValue()) === rowName, rowName);
  await dlg.getByLabel("Price (Rs)", { exact: true }).fill("4321");
  await dlg.getByRole("button", { name: "Save changes" }).click();
  await page.waitForSelector("text=/was saved/", { timeout: 15000 });
  const cat1 = await api("/api/catalog");
  ok("the new price is live in the shop", cat1.products.find((p) => p.name === rowName).price === 4321);
  try {
    await page.goto(BASE + "/product/montessori-discovery-cube", { waitUntil: "load" });
    ok("the product page itself shows the new price (not an old pre-built page)", (await page.content()).includes("4,321"));
    await page.goto(BASE + "/admin/products", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.getByPlaceholder("Search by name or code").fill("Tactile Discovery Cube"); await page.waitForTimeout(400);
  } catch (e) { ok("the product page itself shows the new price (not an old pre-built page)", false, String(e).split("\n")[0]); }

  // --- add a product with a photo
  await page.getByRole("button", { name: "Add product" }).click();
  await page.waitForTimeout(500);
  const add = page.getByRole("dialog");
  await add.getByLabel("Product name").fill("UI Test Block Set");
  await add.getByLabel("Short line under the name").fill("Chunky blocks added from the admin");
  await add.getByRole("button", { name: "Wooden Toys", exact: true }).click();
  await add.getByLabel("Price (Rs)", { exact: true }).fill("2500");
  await add.getByLabel("Units in stock").fill("10");
  await add.getByLabel("About this toy").fill("A set of chunky wooden blocks added from the admin to prove that new products go live at once.");
  await add.getByLabel("Made of").fill("Beechwood");
  await page.setInputFiles("#photo-file", require("node:path").join(__dirname, "..", "..", "public", "images", "sensory-cube.jpg"));
  await page.waitForFunction(() => document.querySelector('[role="dialog"] img[src*="127.0.0.1"], [role="dialog"] img[src*="127.0.0.1%3A9199"]'), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const previewSrc = await add.locator("img").first().getAttribute("src").catch(() => "");
  ok("the uploaded photo shows in the preview", /9199|firebasestorage|_next\/image/.test(previewSrc || ""), (previewSrc || "").slice(0, 90));
  await page.screenshot({ path: `${shots}/fb-admin-product-dialog.png` });
  await add.getByRole("button", { name: "Add product" }).click();
  await page.waitForSelector("text=/was added to the shop/", { timeout: 15000 });
  const cat2 = await api("/api/catalog");
  const mine = cat2.products.find((p) => p.name === "UI Test Block Set");
  ok("the new product is in the shop", !!mine && mine.price === 2500 && mine.media.kind === "photo", mine && mine.slug);

  // --- its page renders (a page that was not built in advance) with the uploaded picture
  await page.goto(BASE + "/product/" + mine.slug, { waitUntil: "load" }); await page.waitForTimeout(2500);
  ok("its product page opens", (await page.getByRole("heading", { name: "UI Test Block Set" }).count()) > 0);
  const loaded = await page.evaluate(() => [...document.images].some((i) => /9199|storage/.test(decodeURIComponent(i.src)) && i.naturalWidth > 0));
  ok("the uploaded photo is displayed on the product page", loaded);
  await page.screenshot({ path: `${shots}/fb-admin-new-product-page.png` });
  ok("it shows in the shop listing", (await (async () => { await page.goto(BASE + "/shop?q=UI+Test", { waitUntil: "load" }); await page.waitForTimeout(2500); return page.getByText("UI Test Block Set").count(); })()) > 0);

  // --- inventory
  await page.goto(BASE + "/admin/inventory", { waitUntil: "load" }); await page.waitForTimeout(2500);
  await page.getByPlaceholder("Search products").fill("UI Test Block");
  await page.waitForTimeout(400);
  const stockInput = page.getByLabel("Units of UI Test Block Set in stock");
  ok("inventory shows the new product with 10 units", (await stockInput.inputValue()) === "10");
  await stockInput.fill("0"); await stockInput.press("Enter");
  await page.waitForSelector("text=Sold out >> nth=0", { timeout: 10000 });
  await page.waitForTimeout(800);
  const cat3 = await api("/api/catalog");
  ok("setting stock to 0 sells the product out in the shop", cat3.products.find((p) => p.name === "UI Test Block Set").stock === 0);

  // --- categories
  await page.goto(BASE + "/admin/categories", { waitUntil: "load" }); await page.waitForTimeout(2500);
  await page.getByRole("switch", { name: /Board Games/i }).click({ force: true });
  await page.waitForTimeout(1500);
  const resp = await page.goto(BASE + "/category/board-games", { waitUntil: "load" });
  ok("a switched-off category is gone from the shop", resp.status() === 404, String(resp.status()));
  await page.goto(BASE + "/admin/categories", { waitUntil: "load" }); await page.waitForTimeout(2500);
  await page.getByRole("switch", { name: /Board Games/i }).click({ force: true });
  await page.waitForTimeout(1500);
  ok("switching it back on restores it", (await page.goto(BASE + "/category/board-games", { waitUntil: "load" })).status() === 200);

  // --- settings
  await page.goto(BASE + "/admin/settings", { waitUntil: "load" }); await page.waitForTimeout(2500);
  ok("the sample-details warning is shown", (await page.getByText(/still the sample ones/).count()) > 0);
  await main().getByLabel("Contact email").fill("hello@ui-test-shop.pk");
  await main().getByLabel("Free standard delivery from (Rs)").fill("9000");
  await main().getByLabel("Bank name").fill("Meezan Bank");
  await main().getByLabel("Account title").fill("ToyTale Pvt Ltd");
  await main().getByLabel("Account number").fill("0123-4567890");
  await main().getByLabel("IBAN").fill("PK36MEZN0001230123456789");
  await main().getByRole("button", { name: "Save settings" }).click();
  await page.waitForSelector("text=/Saved\\./", { timeout: 15000 });
  await page.screenshot({ path: `${shots}/fb-admin-settings.png` });
  await page.goto(BASE + "/contact", { waitUntil: "load" }); await page.waitForTimeout(2000);
  ok("the contact page shows the new email", (await page.getByText("hello@ui-test-shop.pk").count()) > 0);
  await page.goto(BASE + "/", { waitUntil: "load" }); await page.waitForTimeout(2500);
  ok("the home page shows the new free-delivery limit", (await page.getByText(/Free delivery over Rs\s?9,000/).count()) > 0);

  // --- hide and delete
  await page.goto(BASE + "/admin/products", { waitUntil: "load" }); await page.waitForTimeout(2500);
  await page.getByPlaceholder("Search by name or code").fill("UI Test Block");
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Hide UI Test Block Set from the shop" }).click();
  await page.waitForSelector("text=/is now hidden from the shop/", { timeout: 10000 });
  ok("a hidden product leaves the shop", !(await api("/api/catalog")).products.some((p) => p.name === "UI Test Block Set"));
  await page.getByRole("button", { name: "Delete UI Test Block Set" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete product" }).click();
  await page.waitForSelector("text=/was deleted/", { timeout: 10000 });
  ok("a deleted product is gone for good", (await api("/api/admin/products")).products.every((p) => p.name !== "UI Test Block Set"));
  await page.getByPlaceholder("Search by name or code").fill("Horizon Beechwood Rainbow");
  await page.waitForTimeout(400);
  ok("the story toys cannot be deleted", await page.getByRole("button", { name: /^Delete Horizon Beechwood Rainbow/ }).isDisabled());

  ok("no console errors", errs.length === 0, errs.slice(0, 4).join(" | "));
  await browser.close();
  console.log(results.every(Boolean) ? "ALL PASSED" : "SOME FAILED");
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error("CRASH", e); process.exit(2); });
