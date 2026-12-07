import "server-only";
import { applicationDefault, cert, getApps, initializeApp, type App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { BackendNotConfiguredError, getFirebaseConfig } from "./config";
import { keepFederationFresh } from "./federation";

/**
 * Keyless sign-in only: before every use of Firebase, make sure Google's libraries have a current Vercel token to
 * exchange (see federation.ts). With a service-account key, or with the emulators, there is nothing to do.
 */
function keepSignedIn(): void {
  const cfg = getFirebaseConfig();
  const credential = cfg?.credential;
  if (cfg && credential?.kind === "vercel-oidc") {
    process.env.GOOGLE_APPLICATION_CREDENTIALS = keepFederationFresh(credential);
    // Tell Google's libraries the project id. Without it the Firebase Auth part asks a "metadata server" that only exists
    // inside Google's own data centres and waits for its answer (about 16 seconds) before the first sign-in related call of
    // every new server instance. Measured on the first live preview: /api/health?timing=1 showed authFirstCall = 16454ms.
    process.env.GOOGLE_CLOUD_PROJECT ||= cfg.projectId;
  }
}

/**
 * The Firebase Admin SDK, used only on the server. Its privileges ignore Firestore and Storage rules,
 * which is why the browser never gets a Firebase key that can write anything: every change goes through
 * a route that checks who is asking and what they are allowed to do.
 */
function app(): App {
  keepSignedIn();
  const existing = getApps()[0];
  if (existing) return existing;
  const cfg = getFirebaseConfig();
  if (!cfg) throw new BackendNotConfiguredError();
  const c = cfg.credential;
  return initializeApp({
    projectId: cfg.projectId,
    storageBucket: cfg.storageBucket,
    ...(c?.kind === "key" ? { credential: cert({ projectId: cfg.projectId, clientEmail: c.clientEmail, privateKey: c.privateKey }) } : {}),
    // keyless: Google's default credentials (GOOGLE_APPLICATION_CREDENTIALS, set above) act as the service account, which
    // is also the account that signs custom tokens
    ...(c?.kind === "vercel-oidc" ? { credential: applicationDefault(), serviceAccountId: c.serviceAccount } : {}),
  });
}

/**
 * Firebase Auth and Storage are loaded only by the routes that really use them (sign-in, accounts, photo upload).
 * Every other route (the catalogue, orders, searches ...) then starts faster, because these two parts of the SDK are the
 * heaviest to load, and a problem with one of them can never take the whole shop down.
 */
export async function adminAuth(): Promise<Auth> {
  const { getAuth } = await import("firebase-admin/auth");
  return getAuth(app());
}

// While developing, Next reloads this module on every code change but the Firebase app (and its Firestore) lives on,
// and Firestore only accepts its settings once. Keeping the handle on `globalThis` makes a reload reuse it.
const shared = globalThis as typeof globalThis & { __ttFirestore?: Firestore };
export function db(): Firestore {
  keepSignedIn();
  if (shared.__ttFirestore) return shared.__ttFirestore;
  const firestore = getFirestore(app());
  try {
    // optional fields left undefined are simply not stored
    firestore.settings({ ignoreUndefinedProperties: true });
  } catch {
    /* already configured by an earlier load of this module */
  }
  shared.__ttFirestore = firestore;
  return firestore;
}

export async function storageBucket() {
  const cfg = getFirebaseConfig();
  const name = cfg?.storageBucket || (cfg?.emulator.storage ? `${cfg.projectId}.appspot.com` : undefined);
  if (!name) throw new Error("Firebase Storage is not configured (set FIREBASE_STORAGE_BUCKET).");
  const { getStorage } = await import("firebase-admin/storage");
  return getStorage(app()).bucket(name);
}
