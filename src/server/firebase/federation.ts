import "server-only";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Keyless access to Firebase from Vercel ("workload identity federation").
 *
 * Instead of a private key file that could leak, the shop proves who it is with a short-lived token that Vercel signs for
 * this one project. Google trusts that token (docs/FIREBASE_SETUP.md, Part E), swaps it for a one-hour access token of the
 * Firebase service account, and Firestore / Firebase Auth are then used exactly as before.
 *
 * Google's libraries do the swapping; they only need to be told where to read the Vercel token from. That is a small file
 * in the temporary folder, and this module keeps it fresh: every database call first checks it (cheap), and replaces it
 * when the stored token is about to run out. Nothing in here is secret except the token itself, which lives for an hour.
 */

/** Which Google Cloud setup to use. None of these values is secret. */
export interface FederationSettings {
  /** the service account the shop acts as, e.g. firebase-adminsdk-abc12@my-project.iam.gserviceaccount.com */
  serviceAccount: string;
  /** the Google Cloud project NUMBER (digits only) that holds the workload identity pool */
  projectNumber: string;
  poolId: string;
  providerId: string;
}

export class FederationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FederationError";
  }
}

const REQUEST_CONTEXT = Symbol.for("@vercel/request-context");
const TOKEN_HEADER = "x-vercel-oidc-token";
/** replace the stored token once it has less than this long left (Vercel's tokens live for an hour) */
const RENEW_WHEN_LEFT_MS = 20 * 60_000;
/** a token with less than this left is as good as expired for a Google token exchange */
const USABLE_MIN_MS = 30_000;

/** The token for the request being served, or (while the site is being built) the one Vercel puts in the environment. */
export function vercelOidcToken(): string | undefined {
  const context = (globalThis as Record<symbol, unknown>)[REQUEST_CONTEXT] as { get?: () => unknown } | undefined;
  const current = context?.get?.() as { headers?: unknown } | undefined;
  const headers = current?.headers as { get?: (name: string) => string | null } | Record<string, string | string[] | undefined> | undefined;
  let fromRequest: string | undefined;
  if (headers) {
    if (typeof (headers as { get?: unknown }).get === "function") {
      fromRequest = (headers as { get: (name: string) => string | null }).get(TOKEN_HEADER) ?? undefined;
    } else {
      const raw = (headers as Record<string, string | string[] | undefined>)[TOKEN_HEADER];
      fromRequest = Array.isArray(raw) ? raw[0] : raw;
    }
  }
  return fromRequest?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim() || undefined;
}

/** When a token stops being valid, in seconds since 1970 (read from the token itself; it is not checked here, Google does that). */
export function tokenExpiry(token: string): number | undefined {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")) as { exp?: unknown };
    return typeof payload.exp === "number" && Number.isFinite(payload.exp) ? payload.exp : undefined;
  } catch {
    return undefined;
  }
}

/** The "external account" file Google's libraries read: where the Vercel token is, and which service account it may become. */
export function externalAccountConfig(s: FederationSettings, tokenFile: string): Record<string, unknown> {
  return {
    type: "external_account",
    audience: `//iam.googleapis.com/projects/${s.projectNumber}/locations/global/workloadIdentityPools/${s.poolId}/providers/${s.providerId}`,
    subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
    token_url: "https://sts.googleapis.com/v1/token",
    service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${s.serviceAccount}:generateAccessToken`,
    credential_source: { file: tokenFile, format: { type: "text" } },
  };
}

interface State {
  configPath?: string;
  tokenPath?: string;
  /** the settings the files were written for */
  forKey?: string;
  /** when the token now in the file expires (seconds since 1970); 0 when the file holds none yet */
  storedExp: number;
  counter: number;
}

// Next reloads modules while developing and may load this one twice; the files and their bookkeeping must be shared.
const shared = globalThis as typeof globalThis & { __ttFederation?: State };
const state: State = (shared.__ttFederation ??= { storedExp: 0, counter: 0 });

/** Writes a file so that a reader never sees it half written. */
function writeAtomically(path: string, text: string): void {
  const temp = `${path}.${process.pid}.${++state.counter}.tmp`;
  writeFileSync(temp, text, { mode: 0o600 });
  renameSync(temp, path);
}

function ensureFiles(s: FederationSettings, folder: string): { configPath: string; tokenPath: string } {
  const key = JSON.stringify(s);
  if (!state.configPath || !state.tokenPath || state.forKey !== key) {
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    state.tokenPath = join(folder, "vercel-oidc-token");
    state.configPath = join(folder, "google-credentials.json");
    writeAtomically(state.configPath, JSON.stringify(externalAccountConfig(s, state.tokenPath)));
    state.forKey = key;
    state.storedExp = 0;
  }
  return { configPath: state.configPath, tokenPath: state.tokenPath };
}

/**
 * Makes sure Google's libraries have a usable Vercel token to read, and returns the path of the credentials file that
 * points to it (what GOOGLE_APPLICATION_CREDENTIALS must be set to). Call it before every use of Firebase.
 */
export function keepFederationFresh(s: FederationSettings, now: number = Date.now(), folder: string = join(tmpdir(), "toytale-keyless")): string {
  const { configPath, tokenPath } = ensureFiles(s, folder);
  const left = state.storedExp * 1000 - now;
  if (left < RENEW_WHEN_LEFT_MS) {
    const token = vercelOidcToken();
    // a token without a readable expiry is still passed on; Google decides whether it is valid
    const exp = token ? (tokenExpiry(token) ?? Math.floor(now / 1000) + 300) : 0;
    if (token && exp * 1000 - now > USABLE_MIN_MS && exp > state.storedExp) {
      writeAtomically(tokenPath, token);
      state.storedExp = exp;
    } else if (left < USABLE_MIN_MS) {
      throw new FederationError(
        token
          ? "The Vercel token for Firebase has expired. It is renewed with every request; check the server's clock and the OIDC setting."
          : "No Vercel OIDC token was found, so the shop cannot sign in to Firebase without a key. In Vercel: Project -> Settings -> Security -> turn on \"Secure Backend Access with OIDC Federation\"; or add FIREBASE_SERVICE_ACCOUNT instead (docs/FIREBASE_SETUP.md)."
      );
    }
  }
  return configPath;
}

/** Forget what was written (tests only). */
export function resetFederationForTests(): void {
  state.configPath = undefined;
  state.tokenPath = undefined;
  state.forKey = undefined;
  state.storedExp = 0;
}
