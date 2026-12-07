import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Keyless Firebase access from Vercel (src/server/firebase/federation.ts). Plain Node, no emulator: the Vercel request
 * context is faked, the files are written to a temporary folder, and nothing talks to Google.
 */
const federation = await import(pathToFileURL(join(import.meta.dirname, "..", "..", "..", "src", "server", "firebase", "federation.ts")).href);
const { externalAccountConfig, keepFederationFresh, tokenExpiry, vercelOidcToken, resetFederationForTests, FederationError } = federation;

const SETTINGS = { serviceAccount: "firebase-adminsdk-abc12@my-project.iam.gserviceaccount.com", projectNumber: "123456789012", poolId: "vercel", providerId: "vercel" };
const CONTEXT = Symbol.for("@vercel/request-context");
const NOW = 1_800_000_000_000;

/** a token that looks like Vercel's: three parts, the middle one carries `exp` (seconds) */
const jwt = (expMs) => `h.${Buffer.from(JSON.stringify({ exp: Math.floor(expMs / 1000), sub: "owner:team:project:app:environment:production" })).toString("base64url")}.s`;
const serving = (headers) => {
  globalThis[CONTEXT] = { get: () => ({ headers }) };
};

describe("keyless Firebase access", () => {
  let folder;
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "tt-keyless-test-"));
    resetFederationForTests();
    delete globalThis[CONTEXT];
    delete process.env.VERCEL_OIDC_TOKEN;
  });
  afterEach(() => {
    rmSync(folder, { recursive: true, force: true });
    delete globalThis[CONTEXT];
    delete process.env.VERCEL_OIDC_TOKEN;
  });

  test("the credentials file points Google at the pool, the service account and the token file", () => {
    const c = externalAccountConfig(SETTINGS, "/tmp/token");
    assert.equal(c.type, "external_account");
    assert.equal(c.audience, "//iam.googleapis.com/projects/123456789012/locations/global/workloadIdentityPools/vercel/providers/vercel");
    assert.equal(c.subject_token_type, "urn:ietf:params:oauth:token-type:jwt");
    assert.equal(c.token_url, "https://sts.googleapis.com/v1/token");
    assert.equal(c.service_account_impersonation_url, "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/firebase-adminsdk-abc12@my-project.iam.gserviceaccount.com:generateAccessToken");
    assert.deepEqual(c.credential_source, { file: "/tmp/token", format: { type: "text" } });
    assert.ok(!JSON.stringify(c).includes("private_key"), "there is no key in it");
  });

  test("the expiry is read from the token, and junk is not an error", () => {
    assert.equal(tokenExpiry(jwt(NOW + 3_600_000)), Math.floor((NOW + 3_600_000) / 1000));
    assert.equal(tokenExpiry("not-a-token"), undefined);
    assert.equal(tokenExpiry("a.b.c"), undefined);
    assert.equal(tokenExpiry(""), undefined);
  });

  test("the token comes from the request being served, else from the build environment", () => {
    assert.equal(vercelOidcToken(), undefined);
    process.env.VERCEL_OIDC_TOKEN = "from-env";
    assert.equal(vercelOidcToken(), "from-env");
    serving({ "x-vercel-oidc-token": "from-request" });
    assert.equal(vercelOidcToken(), "from-request", "the request's own token wins");
    serving(new Headers({ "x-vercel-oidc-token": "from-headers-object" }));
    assert.equal(vercelOidcToken(), "from-headers-object");
    serving({ "x-vercel-oidc-token": ["first", "second"] });
    assert.equal(vercelOidcToken(), "first");
    serving({ "content-type": "text/html" });
    assert.equal(vercelOidcToken(), "from-env", "a request without the header falls back to the environment");
  });

  test("it writes the credentials file and the token file, readable only by the server", () => {
    const token = jwt(NOW + 3_600_000);
    serving({ "x-vercel-oidc-token": token });
    const path = keepFederationFresh(SETTINGS, NOW, folder);
    assert.equal(path, join(folder, "google-credentials.json"));
    const config = JSON.parse(readFileSync(path, "utf8"));
    assert.equal(config.credential_source.file, join(folder, "vercel-oidc-token"));
    assert.equal(readFileSync(config.credential_source.file, "utf8"), token, "the token is stored as it is, with no extra newline");
    if (process.platform !== "win32") {
      assert.equal(statSync(config.credential_source.file).mode & 0o777, 0o600);
      assert.equal(statSync(path).mode & 0o777, 0o600);
    }
  });

  test("a token with plenty of life left is not replaced on every request; one that is running out is", () => {
    const first = jwt(NOW + 3_600_000);
    const second = jwt(NOW + 3_660_000);
    serving({ "x-vercel-oidc-token": first });
    const path = keepFederationFresh(SETTINGS, NOW, folder);
    const tokenFile = JSON.parse(readFileSync(path, "utf8")).credential_source.file;

    serving({ "x-vercel-oidc-token": second });
    keepFederationFresh(SETTINGS, NOW + 60_000, folder);
    assert.equal(readFileSync(tokenFile, "utf8"), first, "40 minutes or more left: left alone");

    keepFederationFresh(SETTINGS, NOW + 45 * 60_000, folder);
    assert.equal(readFileSync(tokenFile, "utf8"), second, "under 20 minutes left: replaced by the newer token");
  });

  test("an older token never replaces a newer one", () => {
    const newer = jwt(NOW + 3_600_000);
    const older = jwt(NOW + 2_000_000);
    serving({ "x-vercel-oidc-token": newer });
    const path = keepFederationFresh(SETTINGS, NOW, folder);
    const tokenFile = JSON.parse(readFileSync(path, "utf8")).credential_source.file;
    serving({ "x-vercel-oidc-token": older });
    keepFederationFresh(SETTINGS, NOW + 50 * 60_000, folder);
    assert.equal(readFileSync(tokenFile, "utf8"), newer);
  });

  test("with no token at all it says what to switch on, instead of failing later inside Google's library", () => {
    assert.throws(() => keepFederationFresh(SETTINGS, NOW, folder), (e) => e instanceof FederationError && /OIDC/.test(e.message) && /FIREBASE_SERVICE_ACCOUNT/.test(e.message));
  });

  test("a stored token that is still good keeps working when a request carries none (background work)", () => {
    serving({ "x-vercel-oidc-token": jwt(NOW + 3_600_000) });
    keepFederationFresh(SETTINGS, NOW, folder);
    delete globalThis[CONTEXT];
    assert.doesNotThrow(() => keepFederationFresh(SETTINGS, NOW + 30 * 60_000, folder));
    assert.throws(() => keepFederationFresh(SETTINGS, NOW + 3_590_000, folder), FederationError, "but not once it has expired");
  });

  test("an expired token is never written", () => {
    serving({ "x-vercel-oidc-token": jwt(NOW - 1000) });
    assert.throws(() => keepFederationFresh(SETTINGS, NOW, folder), (e) => e instanceof FederationError && /expired/.test(e.message));
  });
});
