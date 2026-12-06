// Browser check of the editable page text (LIVE mode, against the Firebase emulators): the owner edits the home opening, the FAQ,
// a policy page, the footer links and the social profiles in the admin, and the shop shows the new wording.
const { chromium } = require("./playwright.cjs");
const BASE = process.env.BASE || "http://localhost:3399";
const AUTH = "127.0.0.1:9099", FS = "127.0.0.1:8080", PROJECT = "demo-toytale";
const ADMIN = { email: "admin@toytale.test", password: "owner password 2026" };
const results = [];
const ok = (n, c, x = "") => { results.push(!!c); console.log(c ? "OK  " : "FAIL", n, x); };
const hdr = { "content-type": "application/json", origin: BASE, "sec-fetch-site": "same-origin", "x-forwarded-for": "198.51.100.88" };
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
const html = async (path) => (await (await fetch(BASE + path)).text());

(async () => {
  await setupShop();
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const newCtx = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1360, height: 1000 } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem("tt-intro", "1"); sessionStorage.setItem("tt-dock-hint", "1"); } catch {} });
    return ctx;
  };
  const errs = [];
  const watch = (page) => {
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|GL Driver|GPU stall|Encountered a script tag while rendering React component/.test(m.text())) errs.push(`${page.url().replace(BASE, "")} ${m.text().slice(0, 2600)}`); });
    page.on("pageerror", (e) => errs.push(`${page.url().replace(BASE, "")} pageerror ${String(e).slice(0, 200)}`));
  };
  const shots = `${__dirname}/shots`;
  const step = async (page, name, fn) => { try { const r = await fn(); ok(name, true, r ?? ""); } catch (e) { ok(name, false, String(e).split("\n")[0].slice(0, 280)); try { await page.screenshot({ path: `${shots}/content-fail-${name.replace(/\W+/g, "-").slice(0, 40)}.png`, fullPage: true }); } catch {} } };
  const login = async (page, email, password, next) => {
    await page.goto(BASE + "/login?next=" + next, { waitUntil: "load" }); await page.waitForTimeout(1800);
    await page.locator("main").getByLabel("Email", { exact: true }).fill(email);
    await page.locator("main").getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: /^Log in$/ }).first().click();
    await page.waitForURL((u) => u.pathname.startsWith(next), { timeout: 40000 });
  };

  const owner = await newCtx();
  const page = await owner.newPage();
  watch(page);
  const card = (title) => page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) }).first();
  const tab = (name) => page.getByRole("tab", { name, exact: true });
  const saveIn = async (title) => { await card(title).getByRole("button", { name: "Save changes" }).click(); await card(title).getByText("Saved. Your shop shows this now.").waitFor({ timeout: 20000 }); };

  await step(page, "the owner finds Pages & text in the menu", async () => {
    await login(page, ADMIN.email, ADMIN.password, "/admin");
    await page.getByRole("link", { name: "Pages & text" }).first().click();
    await page.waitForURL("**/admin/content", { timeout: 20000 });
    await page.getByRole("heading", { name: "Home page opening" }).waitFor({ timeout: 30000 });
    await page.screenshot({ path: `${shots}/content-admin-home.png`, fullPage: true });
  });
  await step(page, "the placeholder help lists the words and their current values", async () => {
    await page.getByText("Words that fill themselves in").click();
    await page.getByText("{{returnDays}}").first().waitFor({ timeout: 5000 });
    const text = await page.locator("details").first().innerText();
    if (!/Days to return a toy/.test(text) || !/\b7\b/.test(text)) throw new Error("help text: " + text.slice(0, 200));
  });
  await step(page, "an untouched part says it is the original text", async () => {
    await card("Home page opening").getByText("Original text").waitFor({ timeout: 5000 });
    if (!(await card("Home page opening").getByRole("button", { name: "Save changes" }).isDisabled())) throw new Error("Save is enabled with nothing changed");
  });
  await step(page, "changing the headline and words, then saving, changes the home page", async () => {
    const hero = card("Home page opening");
    await hero.getByLabel("Headline", { exact: true }).fill("Eid gifts for curious kids.");
    await hero.getByLabel("Text under the headline").fill("Toys picked with care. Return any toy within {{returnDays}} days{{freeOverClause}}.");
    await hero.getByLabel("Main button: words").fill("See the gifts");
    await hero.getByLabel("Main button: goes to").fill("/category/gifts-collections");
    await saveIn("Home page opening");
    await hero.getByText(/Changed by you/).waitFor({ timeout: 5000 });
    const home = await html("/");
    if (!/Eid gifts for curious kids\./.test(home)) throw new Error("headline missing");
    if (!/Return any toy within 7 days, free delivery over Rs 5,000\./.test(home)) throw new Error("subtitle not filled in");
    if (!/See the gifts/.test(home) || !/href="\/category\/gifts-collections"/.test(home)) throw new Error("button");
  });
  await step(page, "a bad link is refused with a message next to the field, and nothing is saved", async () => {
    const hero = card("Home page opening");
    await hero.getByLabel("Main button: goes to").fill("javascript:alert(1)");
    await hero.getByRole("button", { name: "Save changes" }).click();
    await hero.getByText(/Use a page on this site/).waitFor({ timeout: 15000 });
    await hero.getByText("Some fields need a look").waitFor({ timeout: 5000 });
    if (/javascript:alert/.test(await html("/"))) throw new Error("the bad link was saved");
    await hero.getByRole("button", { name: "Undo my edits" }).click();
    if ((await hero.getByLabel("Main button: goes to").inputValue()) !== "/category/gifts-collections") throw new Error("undo did not restore the saved link");
  });
  await step(page, "the toys picker adds a toy and the row on the home page follows", async () => {
    const row = card("Hand-picked toys row");
    await row.getByLabel("Heading", { exact: true }).fill("Our own picks");
    await row.getByPlaceholder("Type a toy's name to add it…").fill("rainbow");
    await row.getByRole("button", { name: /Rainbow|rainbow/ }).first().click();
    await saveIn("Hand-picked toys row");
    const home = await html("/");
    if (!/Our own picks/.test(home)) throw new Error("heading missing");
    if (/Toys worth the scroll/.test(home)) throw new Error("old heading still there");
  });

  await step(page, "the FAQ editor adds a group and a question that the FAQ page then shows", async () => {
    await tab("FAQ").click();
    const faq = card("Frequently asked questions");
    await faq.getByRole("button", { name: "Add a group" }).click();
    const groups = faq.locator("fieldset");
    const last = groups.last();
    await last.getByLabel("Group name").fill("Gifts");
    await last.getByLabel("Question").first().fill("Do you wrap gifts?");
    await last.getByLabel("Answer").first().fill("Yes, for **free**. Returns take {{returnDays}} days.\n\n- Birthday paper\n- Eid paper");
    await saveIn("Frequently asked questions");
    const page2 = await html("/faq");
    if (!/Do you wrap gifts\?/.test(page2) || !/<strong>free<\/strong>/.test(page2) || !/Returns take 7 days\./.test(page2)) throw new Error("FAQ page");
    if (!/How do I place an order\?/.test(page2)) throw new Error("the other questions disappeared");
  });
  await step(page, "an empty question or answer is refused and marked", async () => {
    const faq = card("Frequently asked questions");
    await faq.getByRole("button", { name: "Add a group" }).click();
    await faq.getByRole("button", { name: "Save changes" }).click();
    await faq.getByText("Give the group a name.").waitFor({ timeout: 15000 });
    await faq.getByText("Write the question.").first().waitFor({ timeout: 5000 });
    await faq.getByRole("button", { name: "Undo my edits" }).click();
  });

  await step(page, "a policy page can be reworded, and gone back to the original", async () => {
    await tab("Policy pages").click();
    await page.getByRole("tab", { name: /Returns & refunds/ }).click();
    const ret = card("Returns & refunds");
    await ret.getByLabel("Short introduction").fill("Our promise to {{storeName}} families.");
    await ret.getByLabel("Section title").first().fill("Change of mind within {{returnDays}} days");
    await saveIn("Returns & refunds");
    let r = await html("/returns");
    if (!/Our promise to ToyTale families\./.test(r) || !/Change of mind within 7 days/.test(r)) throw new Error("returns page not updated");
    await ret.getByRole("button", { name: "Go back to the original text" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, go back" }).click();
    await ret.getByText("Back to the original text.").waitFor({ timeout: 15000 });
    r = await html("/returns");
    if (!/7-day returns/.test(r) || /Our promise to/.test(r)) throw new Error("not restored");
  });

  await step(page, "the footer links and popular searches are editable", async () => {
    await tab("Footer & search").click();
    const links = card("Footer links and search suggestions");
    await links.getByLabel("Line under the logo in the footer").fill("Toys chosen with love. Pay by {{paymentNamesOr}}.");
    await links.getByLabel("Words", { exact: true }).first().fill("All the toys");
    await links.getByRole("button", { name: "Add a search" }).click();
    await links.getByLabel("Search 8", { exact: true }).fill("Eid gifts");
    await saveIn("Footer links and search suggestions");
    const p = await html("/contact");
    if (!/All the toys/.test(p) || !/Toys chosen with love\. Pay by cash on delivery\./.test(p)) throw new Error("footer");
    if (!/Eid gifts/.test(p)) throw new Error("popular search missing from the page data");
  });

  await step(page, "social profiles saved in Settings show in the footer", async () => {
    await page.goto(BASE + "/admin/settings", { waitUntil: "load" });
    await page.getByLabel("Instagram").fill("https://instagram.com/toytale.pk");
    await page.getByRole("button", { name: "Save settings" }).click();
    await page.getByText("Saved. The shop is using the new details now.").waitFor({ timeout: 20000 });
    const p = await html("/contact");
    if (!/href="https:\/\/instagram\.com\/toytale\.pk"/.test(p)) throw new Error("no Instagram link in the footer");
    await page.getByLabel("Facebook").fill("not a link");
    await page.getByRole("button", { name: "Save settings" }).click();
    await page.getByText("Paste the full address of the page, starting with https://").waitFor({ timeout: 15000 });
  });

  // ============================ what a visitor sees
  const visitor = await newCtx();
  const vpage = await visitor.newPage();
  watch(vpage);
  await step(vpage, "the home page shows the owner's headline and the toys row", async () => {
    await vpage.goto(BASE + "/", { waitUntil: "load" });
    await vpage.getByRole("heading", { level: 1, name: "Eid gifts for curious kids." }).waitFor({ timeout: 20000 });
    await vpage.waitForTimeout(1500);
    await vpage.screenshot({ path: `${shots}/content-home.png` });
  });
  await step(vpage, "the footer shows the owner's links and the Instagram profile", async () => {
    await vpage.goto(BASE + "/contact", { waitUntil: "load" });
    await vpage.getByRole("link", { name: "All the toys" }).first().waitFor({ timeout: 20000 });
    await vpage.getByRole("link", { name: "Instagram" }).first().waitFor({ timeout: 5000 });
    await vpage.waitForTimeout(2000); // let the page finish loading before the picture (a screenshot touches form fields)
    await vpage.screenshot({ path: `${shots}/content-footer.png`, fullPage: false });
  });
  await step(vpage, "the search box suggests the owner's popular searches", async () => {
    await vpage.goto(BASE + "/", { waitUntil: "load" }); await vpage.waitForTimeout(1500);
    await vpage.getByRole("button", { name: /^Search toys$/ }).first().click();
    await vpage.getByPlaceholder(/Search toys/).first().click();
    await vpage.getByRole("option", { name: "Eid gifts" }).waitFor({ timeout: 8000 });
  });

  ok("no console errors", errs.length === 0, errs.slice(0, 5).join(" | "));
  await browser.close();
  console.log(results.every(Boolean) ? "ALL PASSED" : "SOME FAILED");
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error("CRASH", e); process.exit(2); });
