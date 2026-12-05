/** Shared helpers for the backend tests: a tiny browser (cookies + same-site headers) and emulator utilities. */
export const BASE = process.env.TEST_BASE_URL || "http://localhost:3399";
export const PROJECT = process.env.GCLOUD_PROJECT || "demo-toytale";
const AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const FIRESTORE = process.env.FIRESTORE_EMULATOR_HOST;

/** Behaves like one visitor's browser: keeps cookies between requests and sends the headers a real page would. */
let visitors = 0;
export class Browser {
  jar = new Map();
  /** every visitor gets their own address, so the "too many tries" guard never mixes tests up */
  ip = `198.18.${Math.floor(++visitors / 250)}.${(visitors % 250) + 1}`;

  get cookie() {
    return [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  has(name) {
    return this.jar.has(name);
  }

  async request(method, path, body, headers = {}) {
    const res = await fetch(`${BASE}${path}`, {
      method,
      redirect: "manual",
      headers: {
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...(this.cookie ? { cookie: this.cookie } : {}),
        origin: BASE,
        "sec-fetch-site": "same-origin",
        "x-forwarded-for": this.ip,
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    for (const line of res.headers.getSetCookie?.() ?? []) {
      const [pair, ...attrs] = line.split(";");
      const eq = pair.indexOf("=");
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const maxAge = attrs.map((a) => a.trim().toLowerCase()).find((a) => a.startsWith("max-age="));
      if (!value || maxAge === "max-age=0") this.jar.delete(name);
      else this.jar.set(name, value);
    }
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      /* not JSON */
    }
    return { status: res.status, json, text, headers: res.headers };
  }

  /** Upload one file the way the admin's picture button does (a multipart form with the field "file"). */
  async upload(path, bytes, { name = "photo.png", type = "image/png" } = {}) {
    const form = new FormData();
    form.append("file", new Blob([bytes], { type }), name);
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { ...(this.cookie ? { cookie: this.cookie } : {}), origin: BASE, "sec-fetch-site": "same-origin", "x-forwarded-for": this.ip },
      body: form,
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      /* not JSON */
    }
    return { status: res.status, json, text };
  }

  get = (path, headers) => this.request("GET", path, undefined, headers);
  post = (path, body, headers) => this.request("POST", path, body ?? {}, headers);
  put = (path, body, headers) => this.request("PUT", path, body, headers);
  patch = (path, body, headers) => this.request("PATCH", path, body, headers);
  del = (path, body, headers) => this.request("DELETE", path, body ?? {}, headers);
}

let counter = 0;
/** A fresh, valid sign-up payload with a unique email. */
export function newCustomer(overrides = {}) {
  counter += 1;
  const n = `${Date.now().toString(36)}${counter}`;
  return { name: "Test Parent", email: `parent-${n}@example.com`, phone: "0300 1234567", password: "correct horse 42", newsletter: true, ...overrides };
}

/** Register a customer and return the signed-in browser with the payload used. */
export async function signedUpBrowser(overrides = {}) {
  const browser = new Browser();
  const customer = newCustomer(overrides);
  const res = await browser.post("/api/auth/register", customer);
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${res.text}`);
  return { browser, customer, uid: res.json.user.uid };
}

/* ----------------------------- emulator utilities ----------------------------- */

export async function clearFirestore() {
  const res = await fetch(`http://${FIRESTORE}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
  if (!res.ok) throw new Error(`could not clear Firestore: ${res.status}`);
}

export async function clearAuth() {
  const res = await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: "DELETE" });
  if (!res.ok) throw new Error(`could not clear Auth: ${res.status}`);
}

/** The emails Firebase "sent" (the Auth emulator keeps the links instead of mailing them). */
export async function oobCodes() {
  const res = await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`);
  return (await res.json()).oobCodes ?? [];
}

/** Click the link in an email: marks the address as verified. */
export async function applyOobCode(oobCode) {
  const res = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update?key=emulator-key`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ oobCode }),
  });
  if (!res.ok) throw new Error(`could not apply the code: ${res.status} ${await res.text()}`);
}

/** Read a Firestore document straight from the emulator (admin access), as a plain object. */
export async function readDoc(path) {
  const res = await fetch(`http://${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, { headers: { authorization: "Bearer owner" } });
  if (res.status === 404) return null;
  const doc = await res.json();
  return fromFirestore(doc.fields ?? {});
}

function fromFirestore(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) out[k] = fromValue(v);
  return out;
}
function fromValue(v) {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue.values ?? []).map(fromValue);
  if ("mapValue" in v) return fromFirestore(v.mapValue.fields ?? {});
  return v;
}

/* ------------------------------------------------------------------- the admin */

export const ADMIN = { email: "admin@toytale.test", password: "owner password 2026" };

/** A browser signed in as the shop owner (an allow-listed, verified address). Creates the account the first time. */
export async function adminBrowser() {
  const b = new Browser();
  let res = await b.post("/api/auth/login", ADMIN);
  if (res.status !== 200) {
    const reg = await b.post("/api/auth/register", { name: "Shop Owner", email: ADMIN.email, phone: "0321 7654321", password: ADMIN.password });
    if (reg.status !== 201) throw new Error(`could not create the admin: ${reg.status} ${reg.text}`);
    const link = (await oobCodes()).filter((c) => c.email === ADMIN.email && c.requestType === "VERIFY_EMAIL").pop();
    await applyOobCode(link.oobCode);
    await new Promise((r) => setTimeout(r, 1100));
    res = await b.post("/api/auth/login", ADMIN);
  }
  if (res.json?.user?.role !== "admin") throw new Error(`the admin is not an admin: ${res.text}`);
  return b;
}

/** A valid product form, with overrides. */
export function productForm(overrides = {}) {
  return {
    name: "Test Wooden Train",
    tag: "All aboard the test railway.",
    brand: "little-oak",
    cats: ["wooden-toys"],
    age: [3, 8],
    price: 4500,
    sale: null,
    stock: 12,
    skills: ["creativity"],
    purposes: ["pretend-social"],
    desc: "A sturdy beechwood train with three carriages, made for rugs, tables and long afternoons.",
    box: ["1 engine", "3 carriages"],
    mat: "Beechwood",
    trending: false,
    bestseller: false,
    published: true,
    ...overrides,
  };
}

/** A real 1×1 PNG picture, small enough to upload in a test. */
export const TINY_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

/** A valid order for the starter shop (one Cloud Cotton Rattle set, cash on delivery, delivered to Lahore), with overrides. */
export function orderBody(overrides = {}) {
  return {
    lines: [{ productId: "cloud-rattle-set", quantity: 1 }],
    delivery: "standard",
    paymentMethod: "cod",
    customer: { name: "Guest Buyer", email: "guest@example.com", phone: "0300 1234567" },
    shipping: { fullName: "Guest Buyer", phone: "0300 1234567", line1: "House 12, Street 4, Gulberg", city: "Lahore", province: "Punjab" },
    billingSameAsShipping: true,
    ...overrides,
  };
}
