import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * How the shop decides whether it is a demo or connected to Firebase, and how it signs in (src/server/firebase/config.ts).
 * Every case loads a fresh copy of the module, because it remembers its first answer.
 */
const configUrl = pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", "server", "firebase", "config.ts")).href;
const { resetCloudinaryForTests } = await import(pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", "server", "cloudinary.ts")).href);
const KEYS = [
  "FIREBASE_SERVICE_ACCOUNT",
  "FIREBASE_PROJECT_ID",
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY",
  "FIREBASE_API_KEY",
  "FIREBASE_STORAGE_BUCKET",
  "FIREBASE_WIF_SERVICE_ACCOUNT",
  "FIREBASE_WIF_PROJECT_NUMBER",
  "FIREBASE_WIF_POOL_ID",
  "FIREBASE_WIF_PROVIDER_ID",
  "FIREBASE_AUTH_EMULATOR_HOST",
  "FIRESTORE_EMULATOR_HOST",
  "FIREBASE_STORAGE_EMULATOR_HOST",
  "GCLOUD_PROJECT",
  "CLOUDINARY_URL",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];
const SA_EMAIL = "firebase-adminsdk-abc12@my-project.iam.gserviceaccount.com";
const KEY_JSON = JSON.stringify({ project_id: "key-project", client_email: "svc@key-project.iam.gserviceaccount.com", private_key: "-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----\\n" });

let saved;
let counter = 0;
const load = async (env = {}) => {
  Object.assign(process.env, env);
  resetCloudinaryForTests();
  return import(`${configUrl}?case=${++counter}`);
};
const quiet = (fn) => {
  const original = console.error;
  const lines = [];
  console.error = (...args) => lines.push(args.join(" "));
  return Promise.resolve(fn(lines)).finally(() => {
    console.error = original;
  });
};

describe("Firebase settings", () => {
  beforeEach(() => {
    saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
    for (const k of KEYS) delete process.env[k];
  });
  afterEach(() => {
    for (const k of KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  test("with no settings the site is the demo", async () => {
    const c = await load();
    assert.equal(c.getFirebaseConfig(), null);
    assert.equal(c.isBackendConfigured(), false);
    assert.equal(c.credentialMode(), "none");
  });

  test("a service-account key works as before", async () => {
    const c = await load({ FIREBASE_SERVICE_ACCOUNT: KEY_JSON, FIREBASE_API_KEY: "web-key" });
    const cfg = c.getFirebaseConfig();
    assert.equal(cfg.projectId, "key-project");
    assert.equal(cfg.credential.kind, "key");
    assert.equal(cfg.credential.clientEmail, "svc@key-project.iam.gserviceaccount.com");
    assert.match(cfg.credential.privateKey, /BEGIN PRIVATE KEY-----\nabc\n/, "escaped newlines are turned back into real ones");
    assert.equal(c.credentialMode(), "service-account-key");
  });

  test("the keyless settings are enough; the project is read from the service account's address", async () => {
    const c = await load({ FIREBASE_WIF_SERVICE_ACCOUNT: SA_EMAIL, FIREBASE_WIF_PROJECT_NUMBER: "123456789012", FIREBASE_API_KEY: "web-key" });
    const cfg = c.getFirebaseConfig();
    assert.equal(cfg.projectId, "my-project");
    assert.deepEqual(cfg.credential, { kind: "vercel-oidc", serviceAccount: SA_EMAIL, projectNumber: "123456789012", poolId: "vercel", providerId: "vercel" });
    assert.equal(c.isBackendConfigured(), true);
    assert.equal(c.credentialMode(), "vercel-oidc");
  });

  test("keyless settings can name another pool and provider, and FIREBASE_PROJECT_ID wins", async () => {
    const c = await load({
      FIREBASE_WIF_SERVICE_ACCOUNT: SA_EMAIL,
      FIREBASE_WIF_PROJECT_NUMBER: "123456789012",
      FIREBASE_WIF_POOL_ID: "my-pool",
      FIREBASE_WIF_PROVIDER_ID: "my-provider",
      FIREBASE_PROJECT_ID: "other-project",
      FIREBASE_API_KEY: "web-key",
    });
    const cfg = c.getFirebaseConfig();
    assert.equal(cfg.projectId, "other-project");
    assert.equal(cfg.credential.poolId, "my-pool");
    assert.equal(cfg.credential.providerId, "my-provider");
  });

  test("a key wins over the keyless settings when both are present", async () => {
    const c = await load({ FIREBASE_SERVICE_ACCOUNT: KEY_JSON, FIREBASE_WIF_SERVICE_ACCOUNT: SA_EMAIL, FIREBASE_WIF_PROJECT_NUMBER: "123456789012", FIREBASE_API_KEY: "web-key" });
    assert.equal(c.getFirebaseConfig().credential.kind, "key");
  });

  test("half-filled or wrong keyless settings leave the demo on, with a clear log line", async () => {
    await quiet(async (lines) => {
      const missingNumber = await load({ FIREBASE_WIF_SERVICE_ACCOUNT: SA_EMAIL, FIREBASE_API_KEY: "web-key" });
      assert.equal(missingNumber.getFirebaseConfig(), null);
      const notAnEmail = await load({ FIREBASE_WIF_SERVICE_ACCOUNT: "my-project", FIREBASE_WIF_PROJECT_NUMBER: "123456789012", FIREBASE_API_KEY: "web-key" });
      assert.equal(notAnEmail.getFirebaseConfig(), null);
      const letters = await load({ FIREBASE_WIF_SERVICE_ACCOUNT: SA_EMAIL, FIREBASE_WIF_PROJECT_NUMBER: "my-project-id", FIREBASE_API_KEY: "web-key" });
      assert.equal(letters.getFirebaseConfig(), null);
      assert.equal(lines.filter((l) => /keyless settings are incomplete/.test(l)).length, 3);
    });
  });

  test("the Web API key is still required", async () => {
    const c = await load({ FIREBASE_WIF_SERVICE_ACCOUNT: SA_EMAIL, FIREBASE_WIF_PROJECT_NUMBER: "123456789012" });
    assert.equal(c.getFirebaseConfig(), null);
  });

  test("the emulators need no credential at all", async () => {
    const c = await load({ FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080", FIREBASE_WIF_SERVICE_ACCOUNT: SA_EMAIL, FIREBASE_WIF_PROJECT_NUMBER: "123456789012" });
    const cfg = c.getFirebaseConfig();
    assert.equal(cfg.credential, undefined);
    assert.equal(c.credentialMode(), "emulator");
  });

  test("photo upload is offered once Cloudinary (or a Storage bucket) is set up", async () => {
    const base = { FIREBASE_WIF_SERVICE_ACCOUNT: SA_EMAIL, FIREBASE_WIF_PROJECT_NUMBER: "123456789012", FIREBASE_API_KEY: "web-key" };
    assert.equal((await load(base)).isStorageConfigured(), false);
    process.env.CLOUDINARY_URL = "cloudinary://111:secret@demo-cloud";
    assert.equal((await load(base)).isStorageConfigured(), true);
    delete process.env.CLOUDINARY_URL;
    process.env.FIREBASE_STORAGE_BUCKET = "my-project.appspot.com";
    assert.equal((await load(base)).isStorageConfigured(), true);
  });
});
