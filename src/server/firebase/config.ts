import "server-only";

/**
 * Where the website's Firebase settings come from, and whether the backend is switched on.
 *
 * Nothing here is required to run the site: with no Firebase variables it stays a frontend demo.
 * Set them (see docs/FIREBASE_SETUP.md) and every login, order and product edit goes through Firebase.
 *
 *   FIREBASE_SERVICE_ACCOUNT   the whole service-account JSON (or the same JSON base64-encoded)
 *     -- or --
 *   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 *   FIREBASE_API_KEY           the project's "Web API key" (Project settings -> General). Not a secret.
 *   FIREBASE_STORAGE_BUCKET    optional, only for product photo uploads
 *   ADMIN_EMAILS               comma-separated emails that may use /admin (the address must be verified)
 *
 * The local Firebase emulators are picked up automatically through FIREBASE_AUTH_EMULATOR_HOST and
 * FIRESTORE_EMULATOR_HOST (and FIREBASE_STORAGE_EMULATOR_HOST), so no credentials are needed to test.
 */

export interface FirebaseConfig {
  projectId: string;
  apiKey: string;
  storageBucket?: string;
  /** undefined when talking to the emulators */
  credential?: { clientEmail: string; privateKey: string };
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
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() || account?.projectId || process.env.GCLOUD_PROJECT || (usingEmulator ? "demo-toytale" : undefined);
  const apiKey = process.env.FIREBASE_API_KEY?.trim() || (usingEmulator ? "emulator-key" : undefined);

  if (!projectId || !apiKey || (!account && !usingEmulator)) {
    cached = null;
    return cached;
  }
  cached = {
    projectId,
    apiKey,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET?.trim() || undefined,
    credential: usingEmulator || !account ? undefined : { clientEmail: account.clientEmail, privateKey: account.privateKey },
    emulator,
  };
  return cached;
}

/** True when Firebase is set up (or the emulators are running). */
export function isBackendConfigured(): boolean {
  return getFirebaseConfig() !== null;
}

/** Whether photo uploads can be offered (a Storage bucket is configured). */
export function isStorageConfigured(): boolean {
  const cfg = getFirebaseConfig();
  return !!cfg && (!!cfg.storageBucket || !!cfg.emulator.storage);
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
