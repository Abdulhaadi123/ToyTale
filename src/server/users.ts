import "server-only";
import type { Profile, SavedAddress } from "@/lib/account/types";
import { db } from "./firebase/admin";

/**
 * Customer profiles in Firestore (`users/{uid}`). Orders are kept separately and are never deleted with the
 * account, because a shop has to keep its sales records.
 */
export interface UserDoc {
  name: string;
  email: string;
  phone: string;
  newsletter: boolean;
  addresses: SavedAddress[];
  /** product ids the customer saved to their wishlist (kept with the account so it follows them to any device) */
  wishlist?: string[];
  createdAt: string;
  updatedAt: string;
}

const users = () => db().collection("users");

export async function getUserDoc(uid: string): Promise<UserDoc | null> {
  const snap = await users().doc(uid).get();
  return snap.exists ? (snap.data() as UserDoc) : null;
}

export async function createUserDoc(uid: string, input: { name: string; email: string; phone: string; newsletter: boolean }): Promise<UserDoc> {
  const now = new Date().toISOString();
  const doc: UserDoc = { ...input, addresses: [], createdAt: now, updatedAt: now };
  await users().doc(uid).set(doc);
  return doc;
}

/** The profile document, created on the fly for accounts that exist in Authentication but not in Firestore yet. */
export async function ensureUserDoc(uid: string, fallback: { name: string; email: string }): Promise<UserDoc> {
  return (await getUserDoc(uid)) ?? createUserDoc(uid, { name: fallback.name, email: fallback.email, phone: "", newsletter: false });
}

export async function updateUserDoc(uid: string, patch: Partial<Pick<UserDoc, "name" | "phone" | "newsletter" | "addresses">>): Promise<void> {
  await users().doc(uid).set({ ...patch, updatedAt: new Date().toISOString() }, { merge: true });
}

export async function getWishlist(uid: string): Promise<string[]> {
  return (await getUserDoc(uid))?.wishlist ?? [];
}

export async function setWishlist(uid: string, ids: string[]): Promise<string[]> {
  const clean = [...new Set(ids)];
  await users().doc(uid).set({ wishlist: clean, updatedAt: new Date().toISOString() }, { merge: true });
  return clean;
}

/** Every account, newest first (for the shop owner). */
export async function listUsers(): Promise<(Omit<UserDoc, "addresses" | "wishlist"> & { id: string; addresses: number })[]> {
  const snap = await users().orderBy("createdAt", "desc").limit(2000).get();
  return snap.docs.map((d) => {
    const u = d.data() as UserDoc;
    return { id: d.id, name: u.name, email: u.email, phone: u.phone, newsletter: !!u.newsletter, createdAt: u.createdAt, updatedAt: u.updatedAt, addresses: (u.addresses ?? []).length };
  });
}

export async function deleteUserDoc(uid: string): Promise<void> {
  await users().doc(uid).delete();
}

export function toProfile(uid: string, doc: UserDoc): Profile {
  return { id: uid, name: doc.name, email: doc.email, phone: doc.phone, createdAt: doc.createdAt, addresses: doc.addresses ?? [], newsletter: !!doc.newsletter };
}
