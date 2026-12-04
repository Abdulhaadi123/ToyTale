import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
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

export function adminAuth(): Auth {
  return getAuth(app());
}

let firestore: Firestore | null = null;
export function db(): Firestore {
  if (firestore) return firestore;
  firestore = getFirestore(app());
  // optional fields left undefined are simply not stored
  firestore.settings({ ignoreUndefinedProperties: true });
  return firestore;
}

export function storageBucket() {
  const cfg = getFirebaseConfig();
  const name = cfg?.storageBucket || (cfg?.emulator.storage ? `${cfg.projectId}.appspot.com` : undefined);
  if (!name) throw new Error("Firebase Storage is not configured (set FIREBASE_STORAGE_BUCKET).");
  return getStorage(app()).bucket(name);
}
