import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Browser, TINY_PNG, adminBrowser, clearAuth, clearFirestore, orderBody, signedUpBrowser } from "./helpers.mjs";

/**
 * The browser never talks to Firestore or Storage directly: every read and write goes through this website's own
 * server routes. The security rules (firestore.rules, storage.rules) back that up by refusing everything, so even
 * someone who copies the project id and tries the database directly, signed in or not, gets nothing.
 */
const FIRESTORE = process.env.FIRESTORE_EMULATOR_HOST;
const AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const STORAGE = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
const PROJECT = process.env.GCLOUD_PROJECT || "demo-toytale";
const BUCKET = process.env.FIREBASE_STORAGE_BUCKET || `${PROJECT}.appspot.com`;
const DOCS = `http://${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents`;

let admin;
let orderId;
let customer;
let customerToken;
let customerUid;

async function idTokenFor(email, password) {
  const res = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=emulator-key`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  assert.equal(res.status, 200);
  const json = await res.json();
  return { token: json.idToken, uid: json.localId };
}

const asVisitor = (token) => (token ? { authorization: `Bearer ${token}` } : {});
const call = (method, path, token, body) =>
  fetch(`${DOCS}/${path}`, { method, headers: { "content-type": "application/json", ...asVisitor(token) }, body: body ? JSON.stringify(body) : undefined });

before(async () => {
  await clearAuth();
  await clearFirestore();
  admin = await adminBrowser();
  assert.equal((await admin.post("/api/admin/import", { samples: true })).status, 200);
  const signedUp = await signedUpBrowser();
  customer = signedUp.customer;
  const placed = await signedUp.browser.post("/api/orders", orderBody({ customer: { name: "Rules Test", email: customer.email, phone: "0300 1234567" } }));
  assert.equal(placed.status, 201, placed.text);
  orderId = placed.json.order.id;
  ({ token: customerToken, uid: customerUid } = await idTokenFor(customer.email, customer.password));
});
after(async () => {
  await clearAuth();
  await clearFirestore();
});

describe("the database cannot be read or changed directly", () => {
  const paths = () => ["products/soft-stack-rings", "settings/store", "coupons/WELCOME10", `orders/${orderId}`, `users/${customerUid}`, "counters/orders"];

  test("a stranger is refused everywhere", async () => {
    for (const path of paths()) {
      assert.equal((await call("GET", path)).status, 403, `read ${path}`);
    }
    for (const collection of ["products", "orders", "users", "coupons", "reviews", "messages", "newsletter", "searches"]) {
      assert.equal((await call("GET", collection)).status, 403, `list ${collection}`);
    }
  });

  test("a signed-in customer is refused too, even for their own records", async () => {
    for (const path of paths()) {
      assert.equal((await call("GET", path, customerToken)).status, 403, `read ${path}`);
    }
    assert.equal((await call("GET", "orders", customerToken)).status, 403, "list the orders");
  });

  test("nobody can write, update or delete from outside the server", async () => {
    const fake = { fields: { name: { stringValue: "hacked" }, price: { integerValue: "1" }, role: { stringValue: "admin" } } };
    for (const token of [undefined, customerToken]) {
      assert.equal((await call("PATCH", "products/soft-stack-rings?updateMask.fieldPaths=price", token, fake)).status, 403, "change a price");
      assert.equal((await call("PATCH", `users/${customerUid}`, token, fake)).status, 403, "change own profile");
      assert.equal((await call("PATCH", `orders/${orderId}?updateMask.fieldPaths=status`, token, { fields: { status: { stringValue: "delivered" } } })).status, 403, "change an order");
      assert.equal((await call("PATCH", "coupons/FREEFOREVER", token, fake)).status, 403, "invent a coupon");
      assert.equal((await call("PATCH", "settings/store?updateMask.fieldPaths=email", token, { fields: { email: { stringValue: "evil@example.com" } } })).status, 403, "change the shop's email");
      assert.equal((await call("DELETE", "products/soft-stack-rings", token)).status, 403, "delete a product");
      assert.equal((await call("DELETE", `orders/${orderId}`, token)).status, 403, "delete an order");
    }
  });

  test("and nothing changed", async () => {
    const products = (await new Browser().get("/api/catalog")).json.products;
    const rainbow = products.find((p) => p.id === "soft-stack-rings");
    assert.notEqual(rainbow.price, 1);
    const order = (await admin.get(`/api/admin/orders/${orderId}`)).json.order;
    assert.equal(order.status, "pending");
    assert.equal((await new Browser().get("/api/coupons/FREEFOREVER")).status, 404);
  });
});

describe("photo storage cannot be used directly", () => {
  const upload = (name, token) =>
    fetch(`http://${STORAGE}/v0/b/${BUCKET}/o?name=${encodeURIComponent(name)}`, { method: "POST", headers: { "content-type": "image/png", ...asVisitor(token) }, body: TINY_PNG });

  test("a stranger and a customer cannot upload", async () => {
    assert.equal((await upload("products/evil.png")).status, 403);
    assert.equal((await upload("products/evil2.png", customerToken)).status, 403);
  });

  test("shoppers can see a product photo through its own link, but cannot browse the bucket", async () => {
    const photo = await admin.upload("/api/admin/upload", TINY_PNG);
    assert.equal(photo.status, 201, photo.text);
    const url = photo.json.url;
    assert.equal((await fetch(url)).status, 200, "the photo's own link works");
    const withoutToken = url.replace(/&token=[^&]+/, "");
    assert.equal((await fetch(withoutToken)).status, 403, "without the secret part of the link there is nothing");
    assert.equal((await fetch(`http://${STORAGE}/v0/b/${BUCKET}/o`)).status, 403, "the bucket cannot be listed");
  });
});
