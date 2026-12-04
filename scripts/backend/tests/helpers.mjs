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
