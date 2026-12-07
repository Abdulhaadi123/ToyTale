import "server-only";
import { getCloudinaryConfig } from "../cloudinary";
import type { FederationSettings } from "./federation";

/**
 * Where the website's Firebase settings come from, and whether the backend is switched on.
 *
 * Nothing here is required to run the site: with no Firebase variables it stays a frontend demo.
 * Set them (see docs/FIREBASE_SETUP.md) and every login, order and product edit goes through Firebase.
 *
 * How the server proves who it is (one of these):
 *   FIREBASE_SERVICE_ACCOUNT   the whole service-account JSON (or the same JSON base64-encoded)
 *     -- or --
 *   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 *     -- or, with no key at all (Vercel only; docs/FIREBASE_SETUP.md, Part E) --
 *   FIREBASE_WIF_SERVICE_ACCOUNT   the Firebase service account's email
 *   FIREBASE_WIF_PROJECT_NUMBER    the Google Cloud project number (digits)
 *   FIREBASE_WIF_POOL_ID / FIREBASE_WIF_PROVIDER_ID   optional, both default to "vercel"
 *
 *   FIREBASE_API_KEY           the project's "Web API key" (Project settings -> General). Not a secret.
 *   FIREBASE_PROJECT_ID        optional with the JSON key or the keyless settings (it is read from them)
 *   CLOUDINARY_URL             optional, for product photo uploads (see ../cloudinary.ts); or FIREBASE_STORAGE_BUCKET
 *   ADMIN_EMAILS               comma-separated emails that may use /admin (the address must be verified)
 *
 * The local Firebase emulators are picked up automatically through FIREBASE_AUTH_EMULATOR_HOST and
 * FIRESTORE_EMULATOR_HOST (and FIREBASE_STORAGE_EMULATOR_HOST), so no credentials are needed to test.
 */

/** How the server signs in to Google: with a service-account key, or keyless through Vercel. */
export type FirebaseCredential =
  | { kind: "key"; clientEmail: string; privateKey: string }
  | ({ kind: "vercel-oidc" } & FederationSettings);

export interface FirebaseConfig {
  projectId: string;
  apiKey: string;
  storageBucket?: string;
  /** undefined when talking to the emulators */
  credential?: FirebaseCredential;
  emulator: { auth?: string; firestore?: string; storage?: string };
}

interface ServiceAccount {
  projectId?: string;
  clientEmail: string;
  privateKey: string;
}

function readServiceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (raw) {
    try {
      const text = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
      const json = JSON.parse(text) as { project_id?: string; client_email?: string; private_key?: string };
      if (json.client_email && json.private_key) {
        return { projectId: json.project_id, clientEmail: json.client_email, privateKey: json.private_key.replace(/\\n/g, "\n") };
      }
    } catch {
      /* fall through to "not configured" */
    }
    // Without this line a badly pasted key silently turns the live shop back into the demo. (Nothing secret is logged.)
    console.error("[firebase] FIREBASE_SERVICE_ACCOUNT is set but is not a usable service-account key. Paste the whole JSON file (or its base64). The site is running as the demo.");
    return null;
  }
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (clientEmail && privateKey) {
    return { projectId: process.env.FIREBASE_PROJECT_ID?.trim(), clientEmail, privateKey: privateKey.replace(/\\n/g, "\n") };
  }
  return null;
}

/** The keyless settings, or null when they are not there (or are half there, which is logged). */
function readFederation(): FederationSettings | null {
  const serviceAccount = process.env.FIREBASE_WIF_SERVICE_ACCOUNT?.trim();
  const projectNumber = process.env.FIREBASE_WIF_PROJECT_NUMBER?.trim();
  if (!serviceAccount && !projectNumber) return null;
  if (!serviceAccount || !projectNumber || !/^\d{6,20}$/.test(projectNumber) || !/^[^@\s]+@[^@\s]+\.iam\.gserviceaccount\.com$/.test(serviceAccount)) {
    console.error("[firebase] The keyless settings are incomplete or wrong. Set FIREBASE_WIF_SERVICE_ACCOUNT (the service account's email) and FIREBASE_WIF_PROJECT_NUMBER (digits only). The site is running as the demo.");
    return null;
  }
  return {
    serviceAccount,
    projectNumber,
    poolId: process.env.FIREBASE_WIF_POOL_ID?.trim() || "vercel",
    providerId: process.env.FIREBASE_WIF_PROVIDER_ID?.trim() || "vercel",
  };
}

/** The project a service account belongs to, read from its address (name@PROJECT.iam.gserviceaccount.com). */
function projectOf(serviceAccount: string): string | undefined {
  return /@([a-z][a-z0-9-]*[a-z0-9])\.iam\.gserviceaccount\.com$/.exec(serviceAccount)?.[1];
}

let cached: FirebaseConfig | null | undefined;

/** The Firebase settings, or null when the backend is not set up (the site then runs as the demo). */
export function getFirebaseConfig(): FirebaseConfig | null {
  if (cached !== undefined) return cached;
  const emulator = {
    auth: process.env.FIREBASE_AUTH_EMULATOR_HOST || undefined,
    firestore: process.env.FIRESTORE_EMULATOR_HOST || undefined,
    storage: process.env.FIREBASE_STORAGE_EMULATOR_HOST || undefined,
  };
  const usingEmulator = !!(emulator.auth && emulator.firestore);
  const account = readServiceAccount();
  // a key, when there is one, wins over the keyless settings
  const federation = account ? null : readFederation();
  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    account?.projectId ||
    (federation ? projectOf(federation.serviceAccount) : undefined) ||
    process.env.GCLOUD_PROJECT ||
    (usingEmulator ? "demo-toytale" : undefined);
  const apiKey = process.env.FIREBASE_API_KEY?.trim() || (usingEmulator ? "emulator-key" : undefined);

  if (!projectId || !apiKey || (!account && !federation && !usingEmulator)) {
    cached = null;
    return cached;
  }
  let credential: FirebaseCredential | undefined;
  if (!usingEmulator) {
    if (account) credential = { kind: "key", clientEmail: account.clientEmail, privateKey: account.privateKey };
    else if (federation) credential = { kind: "vercel-oidc", ...federation };
  }
  cached = {
    projectId,
    apiKey,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET?.trim() || undefined,
    credential,
    emulator,
  };
  return cached;
}

/** How the server signs in to Google, for the health check. */
export function credentialMode(): "emulator" | "service-account-key" | "vercel-oidc" | "none" {
  const cfg = getFirebaseConfig();
  if (!cfg) return "none";
  if (!cfg.credential) return "emulator";
  return cfg.credential.kind === "key" ? "service-account-key" : "vercel-oidc";
}

/** True when Firebase is set up (or the emulators are running). */
export function isBackendConfigured(): boolean {
  return getFirebaseConfig() !== null;
}

/** Whether photo uploads can be offered: Cloudinary is set up, or (needs the paid Blaze plan) a Firebase Storage bucket is. */
export function isStorageConfigured(): boolean {
  const cfg = getFirebaseConfig();
  return !!cfg && (!!getCloudinaryConfig() || !!cfg.storageBucket || !!cfg.emulator.storage);
}

export class BackendNotConfiguredError extends Error {
  constructor() {
    super("Firebase is not configured. The site is running as a frontend demo.");
    this.name = "BackendNotConfiguredError";
  }
}

/** The emails allowed into /admin, lower-case. The address must also be verified with Firebase. */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
