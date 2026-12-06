// End-to-end browser check of the customer and admin login screens against the emulators (site in live mode on :3399).
const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3399";
const AUTH = "127.0.0.1:9099", PROJECT = "demo-toytale";
const ok = (n, c, x = "") => console.log(c ? "OK  " : "FAIL", n, x);
(async () => {
  await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: "DELETE" });
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); } catch {} });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|GL Driver|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => errs.push("pageerror " + String(e).slice(0, 200)));
  const email = `ui-${Date.now().toString(36)}@example.com`;

  // 1. register
  await page.goto(BASE + "/register", { waitUntil: "load" }); await page.waitForTimeout(2500);
  ok("no demo note when Firebase is on", (await page.getByText("Demo accounts.").count()) === 0);
  await page.locator("main").getByLabel("Full name", { exact: true }).fill("Ayesha Khan");
  await page.locator("main").getByLabel("Email", { exact: true }).fill(email);
  await page.locator("main").getByLabel("Mobile number", { exact: true }).fill("0300 1234567");
  await page.locator("main").getByLabel("Password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForTimeout(600);
  ok("short password is stopped with a message", (await page.getByText("Use at least 8 characters.").count()) > 0);
  await page.locator("main").getByLabel("Password", { exact: true }).fill("a long safe password 7");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/account", { timeout: 15000 });
  await page.waitForTimeout(1200);
  ok("signed in and sent to the account page", /Hello, Ayesha/.test(await page.locator("main").innerText()));
  ok("verify-email banner is shown", (await page.getByText("Please verify your email.").count()) > 0);
  const headerLabel = await page.locator('header a[href="/account"]').first().getAttribute("aria-label").catch(() => null);
  ok("header knows who is signed in", /Your account, Ayesha Khan/.test(headerLabel || ""), headerLabel || "");
  await page.screenshot({ path: `${__dirname}/shots/fb-account.png` });

  // 2. reload keeps the session
  await page.reload({ waitUntil: "load" }); await page.waitForTimeout(2000);
  ok("still signed in after a reload", /Hello, Ayesha/.test(await page.locator("main").innerText()));

  // 3. addresses persist
  await page.goto(BASE + "/account/addresses", { waitUntil: "load" }); await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Add an address" }).first().click();
  await page.locator("main").getByLabel("House, street and area", { exact: true }).fill("House 12, Street 4, Gulberg");
  await page.locator("main").getByLabel("City", { exact: true }).fill("Lahore");
  await page.waitForTimeout(200);
  await page.getByRole("button", { name: "Save address" }).click();
  await page.waitForTimeout(1200);
  ok("address appears after saving", (await page.getByText("House 12, Street 4, Gulberg").count()) > 0);
  await page.reload({ waitUntil: "load" }); await page.waitForTimeout(1800);
  ok("address is still there after a reload (saved in Firestore)", (await page.getByText("House 12, Street 4, Gulberg").count()) > 0);

  // 4. checkout is prefilled from the account
  await page.goto(BASE + "/shop", { waitUntil: "load" }); await page.waitForTimeout(2500);
  await page.getByRole("button", { name: /^Add .* to your cart/ }).first().click({ force: true });
  await page.waitForTimeout(1200);
  await page.goto(BASE + "/checkout", { waitUntil: "load" }); await page.waitForTimeout(2500);
  const emailVal = await page.locator("main").getByLabel("Email", { exact: true }).first().inputValue().catch(() => "");
  ok("checkout is prefilled with the account email", emailVal === email, emailVal);

  // 5. settings: change name, change password, log out, log back in with the new password
  await page.goto(BASE + "/account/settings", { waitUntil: "load" }); await page.waitForTimeout(1500);
  await page.locator("main").getByLabel("Full name", { exact: true }).fill("Ayesha K. Khan");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.waitForSelector("text=Saved.", { timeout: 8000 });
  ok("profile changes save", true);
  await page.locator("main").getByLabel("Current password", { exact: true }).fill("a long safe password 7");
  await page.locator("main").getByLabel("New password", { exact: true }).fill("another long password 8");
  await page.locator("main").getByLabel("Repeat the new password", { exact: true }).fill("another long password 8");
  await page.getByRole("button", { name: "Update password" }).click();
  await page.waitForSelector("text=Password updated.", { timeout: 8000 });
  ok("password changes", true);
  await page.goto(BASE + "/account", { waitUntil: "load" }); await page.waitForTimeout(1500);
  ok("still signed in on this device after the change", /Hello, Ayesha/.test(await page.locator("main").innerText()));
  await page.getByRole("button", { name: "Log out" }).click();
  await page.waitForURL(BASE + "/", { timeout: 10000 });
  await page.waitForTimeout(800);
  ok("logged out", (await page.locator('header a[href="/login"]').count()) > 0);
  await page.goto(BASE + "/login", { waitUntil: "load" }); await page.waitForTimeout(2000);
  await page.locator("main").getByLabel("Email", { exact: true }).fill(email);
  await page.locator("main").getByLabel("Password", { exact: true }).fill("a long safe password 7");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForTimeout(1500);
  ok("the old password is refused", (await page.getByText("don't match").count()) > 0);
  await page.locator("main").getByLabel("Password", { exact: true }).fill("another long password 8");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/account", { timeout: 15000 });
  ok("the new password works", true);

  // 6. forgot password
  const out = await ctx.newPage();
  await out.goto(BASE + "/forgot-password", { waitUntil: "load" }); await out.waitForTimeout(2000);
  await out.locator("main").getByLabel("Email", { exact: true }).fill(email);
  await out.getByRole("button", { name: "Send reset link" }).click();
  await out.waitForSelector("text=a reset link is on its way", { timeout: 10000 });
  ok("forgot password confirms", true);

  // 7. the admin
  await ctx.clearCookies();
  const anon = await ctx.newPage();
  await anon.goto(BASE + "/admin", { waitUntil: "load" }); await anon.waitForTimeout(2500);
  ok("signed-out visitors are sent to the login page", anon.url().includes("/login") && /next=(%2F|\/)admin/.test(anon.url()), anon.url());
  await anon.locator("main").getByLabel("Email", { exact: true }).fill(email);
  await anon.locator("main").getByLabel("Password", { exact: true }).fill("another long password 8");
  await anon.getByRole("button", { name: "Log in" }).click();
  await anon.waitForTimeout(2500);
  ok("a customer sees the no-access page", (await anon.getByText("This area is for the shop team").count()) > 0, anon.url());
  await ctx.clearCookies();

  // 8. the real admin: register the allow-listed address, verify it (the emulator keeps the email's link), log in
  const adminPage = await ctx.newPage();
  await adminPage.goto(BASE + "/register", { waitUntil: "load" }); await adminPage.waitForTimeout(2000);
  await adminPage.locator("main").getByLabel("Full name", { exact: true }).fill("Shop Owner");
  await adminPage.locator("main").getByLabel("Email", { exact: true }).fill("admin@toytale.test");
  await adminPage.locator("main").getByLabel("Mobile number", { exact: true }).fill("0321 7654321");
  await adminPage.locator("main").getByLabel("Password", { exact: true }).fill("owner password 2026");
  await adminPage.getByRole("button", { name: "Create account" }).click();
  await adminPage.waitForURL("**/account", { timeout: 15000 });
  const codes = (await (await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()).oobCodes;
  const verify = codes.filter((c) => c.email === "admin@toytale.test" && c.requestType === "VERIFY_EMAIL").pop();
  await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update?key=x`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ oobCode: verify.oobCode }) });
  await adminPage.goto(BASE + "/admin", { waitUntil: "load" }); await adminPage.waitForTimeout(2000);
  ok("before verifying and logging in again, the owner is not yet an admin", (await adminPage.getByText("This area is for the shop team").count()) > 0);
  await adminPage.getByRole("button", { name: "Log out" }).click();
  await adminPage.waitForURL("**/login**", { timeout: 10000 });
  await adminPage.locator("main").getByLabel("Email", { exact: true }).fill("admin@toytale.test");
  await adminPage.locator("main").getByLabel("Password", { exact: true }).fill("owner password 2026");
  await adminPage.getByRole("button", { name: "Log in" }).click();
  await adminPage.waitForURL("**/admin", { timeout: 15000 });
  await adminPage.waitForTimeout(1500);
  ok("the verified owner reaches the admin", (await adminPage.getByText("Connected to Firebase").count()) > 0 && (await adminPage.getByText("Signed in as admin@toytale.test").count()) > 0);
  await adminPage.screenshot({ path: `${__dirname}/shots/fb-admin.png` });
  await adminPage.getByRole("button", { name: "Log out" }).first().click();
  await adminPage.waitForURL("**/login**", { timeout: 10000 });
  ok("admin log out returns to the login page", true);

  await errs.length ? console.log("CONSOLE ERRORS:", errs.join(" | ")) : console.log("no console errors");
  await browser.close();
})().catch((e) => { console.log("FAILED:", e.message.split("\n")[0]); process.exit(1); });
