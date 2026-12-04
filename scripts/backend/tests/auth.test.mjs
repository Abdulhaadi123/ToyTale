import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Browser, applyOobCode, clearAuth, clearFirestore, newCustomer, oobCodes, readDoc, signedUpBrowser } from "./helpers.mjs";

before(async () => {
  await clearAuth();
  await clearFirestore();
});
after(async () => {
  await clearAuth();
  await clearFirestore();
});

describe("anonymous visitors", () => {
  test("nobody is signed in and no session is created", async () => {
    const b = new Browser();
    const res = await b.get("/api/auth/me");
    assert.equal(res.status, 200);
    assert.deepEqual(res.json, { user: null, profile: null });
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  test("account routes need a login", async () => {
    const b = new Browser();
    for (const [method, path] of [["get", "/api/account"], ["patch", "/api/account"], ["put", "/api/account/addresses"], ["post", "/api/account/password"], ["del", "/api/account"]]) {
      const res = await b[method](path, method === "get" ? undefined : {});
      assert.equal(res.status, 401, `${method} ${path}`);
      assert.equal(res.json.error.code, "signed-out");
    }
  });
});

describe("registration", () => {
  test("creates the account, saves the profile and signs the person in", async () => {
    const b = new Browser();
    const customer = newCustomer();
    const res = await b.post("/api/auth/register", customer);
    assert.equal(res.status, 201);
    assert.equal(res.json.user.email, customer.email);
    assert.equal(res.json.user.role, "customer");
    assert.equal(res.json.user.emailVerified, false);
    assert.equal(res.json.profile.name, "Test Parent");
    assert.equal(res.json.profile.newsletter, true);
    assert.ok(b.has("tt_session"), "session cookie is set");
    assert.ok(b.has("tt_auth"), "hint cookie is set");

    const me = await b.get("/api/auth/me");
    assert.equal(me.json.user.email, customer.email);
    assert.equal(me.json.profile.phone, "0300 1234567");

    const stored = await readDoc(`users/${res.json.user.uid}`);
    assert.equal(stored.email, customer.email);
    assert.equal(stored.name, "Test Parent");
  });

  test("the session cookie cannot be read by page scripts", async () => {
    const b = new Browser();
    const res = await b.post("/api/auth/register", newCustomer());
    const cookies = res.headers.getSetCookie();
    const session = cookies.find((c) => c.startsWith("tt_session="));
    const hint = cookies.find((c) => c.startsWith("tt_auth="));
    assert.match(session, /HttpOnly/i);
    assert.match(session, /SameSite=lax/i);
    assert.doesNotMatch(hint, /HttpOnly/i);
  });

  test("sends the verification email", async () => {
    const customer = newCustomer();
    await new Browser().post("/api/auth/register", customer);
    const codes = await oobCodes();
    assert.ok(codes.some((c) => c.email === customer.email && c.requestType === "VERIFY_EMAIL"));
  });

  test("an email can only be used once", async () => {
    const customer = newCustomer();
    assert.equal((await new Browser().post("/api/auth/register", customer)).status, 201);
    const again = await new Browser().post("/api/auth/register", { ...customer, name: "Someone Else" });
    assert.equal(again.status, 409);
    assert.equal(again.json.error.code, "email-exists");
    assert.ok(again.json.error.fields.email);
  });

  test("email addresses are not case sensitive", async () => {
    const customer = newCustomer();
    await new Browser().post("/api/auth/register", customer);
    const again = await new Browser().post("/api/auth/register", { ...customer, email: customer.email.toUpperCase() });
    assert.equal(again.status, 409);
  });

  test("bad input is rejected with a message for each field", async () => {
    const b = new Browser();
    const res = await b.post("/api/auth/register", { name: "A", email: "not-an-email", phone: "12345", password: "short" });
    assert.equal(res.status, 422);
    assert.equal(res.json.error.code, "invalid");
    for (const field of ["name", "email", "phone", "password"]) assert.ok(res.json.error.fields[field], `${field} has a message`);
    assert.equal(b.has("tt_session"), false);
  });

  test("garbage bodies are handled", async () => {
    const res = await new Browser().request("POST", "/api/auth/register", undefined, { "content-type": "application/json" });
    assert.equal(res.status, 400);
  });
});

describe("login and logout", () => {
  test("the right password signs in, the wrong one does not", async () => {
    const { customer } = await signedUpBrowser();
    const bad = new Browser();
    const wrong = await bad.post("/api/auth/login", { email: customer.email, password: "not the password" });
    assert.equal(wrong.status, 401);
    assert.equal(wrong.json.error.code, "invalid-credentials");
    assert.equal(bad.has("tt_session"), false);

    const unknown = await new Browser().post("/api/auth/login", { email: "nobody-here@example.com", password: "whatever 123" });
    assert.equal(unknown.status, 401);
    assert.equal(unknown.json.error.message, wrong.json.error.message, "an unknown email looks exactly like a wrong password");

    const good = new Browser();
    const ok = await good.post("/api/auth/login", { email: customer.email.toUpperCase(), password: customer.password });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.profile.email, customer.email);
    assert.ok(good.has("tt_session"));
  });

  test("logging out removes the session", async () => {
    const { browser } = await signedUpBrowser();
    assert.ok((await browser.get("/api/auth/me")).json.user);
    const out = await browser.post("/api/auth/logout");
    assert.equal(out.status, 200);
    assert.equal(browser.has("tt_session"), false);
    assert.deepEqual((await browser.get("/api/auth/me")).json.user, null);
  });

  test("a tampered session cookie is not accepted and is cleared", async () => {
    const b = new Browser();
    b.jar.set("tt_session", "not-a-real-cookie");
    b.jar.set("tt_auth", "1");
    const res = await b.get("/api/auth/me");
    assert.equal(res.status, 200);
    assert.equal(res.json.user, null);
    assert.equal(b.has("tt_auth"), false, "the hint cookie is cleared so the page stops asking");
  });
});

describe("profile and addresses", () => {
  test("name, phone and newsletter can be changed", async () => {
    const { browser } = await signedUpBrowser();
    const res = await browser.patch("/api/account", { name: "New Name", phone: "+92 321 7654321", newsletter: false });
    assert.equal(res.status, 200);
    assert.equal(res.json.profile.name, "New Name");
    assert.equal(res.json.profile.phone, "+92 321 7654321");
    assert.equal(res.json.profile.newsletter, false);
    const me = await browser.get("/api/auth/me");
    assert.equal(me.json.profile.name, "New Name");
  });

  test("invalid changes are refused", async () => {
    const { browser } = await signedUpBrowser();
    assert.equal((await browser.patch("/api/account", { phone: "12" })).status, 422);
    assert.equal((await browser.patch("/api/account", {})).status, 422);
  });

  const address = (id, extra = {}) => ({
    id,
    label: "Home",
    isDefault: false,
    fullName: "Test Parent",
    phone: "0300 1234567",
    line1: "House 12, Street 4, Gulberg",
    city: "Lahore",
    province: "Punjab",
    ...extra,
  });

  test("saved addresses always have exactly one default", async () => {
    const { browser } = await signedUpBrowser();
    let res = await browser.put("/api/account/addresses", [address("a1"), address("a2", { label: "Office" })]);
    assert.equal(res.status, 200);
    assert.deepEqual(res.json.profile.addresses.map((a) => a.isDefault), [true, false], "the first becomes the default");

    res = await browser.put("/api/account/addresses", [address("a1", { isDefault: true }), address("a2", { isDefault: true })]);
    assert.equal(res.json.profile.addresses.filter((a) => a.isDefault).length, 1, "two defaults are reduced to one");

    res = await browser.put("/api/account/addresses", []);
    assert.deepEqual(res.json.profile.addresses, []);
  });

  test("addresses are validated and capped", async () => {
    const { browser } = await signedUpBrowser();
    assert.equal((await browser.put("/api/account/addresses", [address("a1", { phone: "nope" })])).status, 422);
    assert.equal((await browser.put("/api/account/addresses", [address("a1", { province: "Atlantis" })])).status, 422);
    const many = Array.from({ length: 11 }, (_, i) => address(`a${i}`));
    assert.equal((await browser.put("/api/account/addresses", many)).status, 422);
  });

  test("people only ever see their own data", async () => {
    const one = await signedUpBrowser();
    const two = await signedUpBrowser();
    await one.browser.put("/api/account/addresses", [address("mine")]);
    const theirs = await two.browser.get("/api/account");
    assert.equal(theirs.json.profile.addresses.length, 0);
    assert.notEqual(theirs.json.profile.id, one.uid);
  });
});

describe("passwords", () => {
  test("changing the password checks the old one, signs out other devices and keeps this one signed in", async () => {
    const { browser: phone, customer } = await signedUpBrowser();
    const laptop = new Browser();
    assert.equal((await laptop.post("/api/auth/login", { email: customer.email, password: customer.password })).status, 200);
    await new Promise((r) => setTimeout(r, 1200)); // Firebase tracks "signed in before" to the second

    const wrong = await phone.post("/api/account/password", { currentPassword: "nope nope nope", newPassword: "a brand new pass 9" });
    assert.equal(wrong.status, 401);
    assert.ok(wrong.json.error.fields.currentPassword);

    const weak = await phone.post("/api/account/password", { currentPassword: customer.password, newPassword: "short" });
    assert.equal(weak.status, 422);

    const changed = await phone.post("/api/account/password", { currentPassword: customer.password, newPassword: "a brand new pass 9" });
    assert.equal(changed.status, 200);

    assert.ok((await phone.get("/api/auth/me")).json.user, "this device stays signed in");
    assert.equal((await laptop.get("/api/auth/me")).json.user, null, "the other device is signed out");

    assert.equal((await new Browser().post("/api/auth/login", { email: customer.email, password: customer.password })).status, 401, "old password no longer works");
    assert.equal((await new Browser().post("/api/auth/login", { email: customer.email, password: "a brand new pass 9" })).status, 200);
  });

  test("forgot password answers the same for known and unknown emails", async () => {
    const { customer } = await signedUpBrowser();
    const known = await new Browser().post("/api/auth/forgot", { email: customer.email });
    const unknown = await new Browser().post("/api/auth/forgot", { email: "ghost-user@example.com" });
    assert.equal(known.status, 200);
    assert.equal(unknown.status, 200);
    assert.deepEqual(known.json, unknown.json);
    const codes = await oobCodes();
    assert.ok(codes.some((c) => c.email === customer.email && c.requestType === "PASSWORD_RESET"), "a reset link was created for the real account");
    assert.ok(!codes.some((c) => c.email === "ghost-user@example.com"));
  });

  test("a bad email address is rejected before anything is sent", async () => {
    assert.equal((await new Browser().post("/api/auth/forgot", { email: "nope" })).status, 422);
  });
});

describe("the admin", () => {
  test("only an allow-listed address that is verified becomes an admin", async () => {
    const admin = await signedUpBrowser({ email: "admin@toytale.test" });
    assert.equal((await admin.browser.get("/api/auth/me")).json.user.role, "customer", "not an admin until the address is verified");

    const link = (await oobCodes()).filter((c) => c.email === "admin@toytale.test" && c.requestType === "VERIFY_EMAIL").pop();
    assert.ok(link, "a verification link was sent");
    await applyOobCode(link.oobCode);

    const again = new Browser();
    const login = await again.post("/api/auth/login", { email: "admin@toytale.test", password: admin.customer.password });
    assert.equal(login.json.user.emailVerified, true);
    assert.equal(login.json.user.role, "admin");
    assert.equal((await again.get("/api/auth/me")).json.user.role, "admin");

    const stranger = await signedUpBrowser();
    assert.equal((await stranger.browser.get("/api/auth/me")).json.user.role, "customer");
  });
});

describe("safety", () => {
  test("requests from another website are refused", async () => {
    const { browser } = await signedUpBrowser();
    const crossSite = await browser.patch("/api/account", { name: "Hacked" }, { "sec-fetch-site": "cross-site", origin: "https://evil.example" });
    assert.equal(crossSite.status, 403);
    const wrongOrigin = await browser.patch("/api/account", { name: "Hacked" }, { "sec-fetch-site": "", origin: "https://evil.example" });
    assert.equal(wrongOrigin.status, 403);
    assert.notEqual((await browser.get("/api/account")).json.profile.name, "Hacked");
  });

  test("too many wrong passwords are slowed down", async () => {
    const { customer } = await signedUpBrowser();
    const attacker = new Browser();
    attacker.ip = "192.0.2.99";
    let last;
    for (let i = 0; i < 12; i++) last = await attacker.post("/api/auth/login", { email: customer.email, password: `guess number ${i}` });
    assert.equal(last.status, 429);
    assert.equal(last.json.error.code, "rate-limited");
    assert.ok(Number(last.headers.get("retry-after")) > 0);
    // someone else on another connection is not affected
    const owner = new Browser();
    assert.equal((await owner.post("/api/auth/login", { email: customer.email, password: customer.password })).status, 200);
  });
});

describe("deleting an account", () => {
  test("needs the password, then removes the login and the profile", async () => {
    const { browser, customer, uid } = await signedUpBrowser();
    const wrong = await browser.del("/api/account", { password: "wrong password!" });
    assert.equal(wrong.status, 401);
    assert.ok((await browser.get("/api/auth/me")).json.user, "still signed in after a wrong password");

    const done = await browser.del("/api/account", { password: customer.password });
    assert.equal(done.status, 200);
    assert.equal(browser.has("tt_session"), false);
    assert.equal(await readDoc(`users/${uid}`), null, "the profile document is gone");
    assert.equal((await new Browser().post("/api/auth/login", { email: customer.email, password: customer.password })).status, 401);
  });
});
