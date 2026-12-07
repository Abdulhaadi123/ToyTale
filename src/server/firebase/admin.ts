import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { BackendNotConfiguredError, getFirebaseConfig } from "./config";

/**
 * The Firebase Admin SDK, used only on the server. Its privileges ignore Firestore and Storage rules,
 * which is why the browser never gets a Firebase key that can write anything: every change goes through
 * a route that checks who is asking and what they are allowed to do.
 */
function app(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const cfg = getFirebaseConfig();
  if (!cfg) throw new BackendNotConfiguredError();
  return initializeApp({
    projectId: cfg.projectId,
    storageBucket: cfg.storageBucket,
    ...(cfg.credential ? { credential: cert({ projectId: cfg.projectId, clientEmail: cfg.credential.clientEmail, privateKey: cfg.credential.privateKey }) } : {}),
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
