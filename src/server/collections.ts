import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import * as z from "zod";
import { ART_KINDS } from "@/components/product/art/kinds";
import { DEFAULT_COLLECTIONS, DEFAULT_COLLECTION_DEFS, withCollectionPalette, type Collection, type CollectionDef } from "@/data/catalog/collections";
import { PAL } from "@/data/catalog/taxonomy";
import { CACHE_SECONDS } from "./cache";
import { CATEGORY_ID } from "./categories";
import { db } from "./firebase/admin";
import { isBackendConfigured } from "./firebase/config";
import { ApiError } from "./http";

/**
 * The shop's collections: hand-picked sets of toys ("The Builders", "Birthday Gift Guide"...). With Firebase on,
 * Firestore (`collections/{id}`) is the only source: nothing is read from code. The starter list in
 * src/data/catalog/collections.ts is copied into Firestore once (see `seedStarterCollections`) and is used directly only
 * by the browser-only demo. A document called `_order` holds the order they are shown in (and the `seeded` mark).
 */

export const COLLECTIONS_TAG = "collections";
const ORDER_DOC = "_order";
const col = () => db().collection("collections");

interface CollectionDoc extends CollectionDef {
  /** switched off: not shown in the shop (the toys stay on sale) */
  hidden: boolean;
  updatedAt: string;
}

/* ---------------------------------------------------------------- what may be saved */

const text = (max: number) => z.string().trim().max(max);
const COLLECTION_ID = CATEGORY_ID; // the same kind of web address: letters, numbers and dashes
const ART = z.enum(ART_KINDS as unknown as [string, ...string[]]);
const PALETTE = z.enum(Object.keys(PAL) as [string, ...string[]]);
const productId = z.string().trim().min(1).max(80);

const fields = {
  name: text(60).min(2, "Give the collection a name."),
  kicker: text(60),
  blurb: text(300).min(3, "Add a line or two about it."),
  storyLine: text(160),
  art: ART,
  pal: PALETTE,
  tint: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #f5dc9a."),
  productIds: z
    .array(productId)
    .min(1, "Add at least one toy.")
    .max(40, "A collection can hold up to 40 toys.")
    .refine((ids) => new Set(ids).size === ids.length, "A toy can only be in a collection once."),
  hidden: z.boolean(),
};

export const collectionInputSchema = z.object({ ...fields, hidden: fields.hidden.optional() });
export const collectionPatchSchema = z.object(fields).partial().refine((v) => Object.keys(v).length > 0, "Nothing to change.");
export const collectionOrderSchema = z.object({ ids: z.array(z.string().regex(COLLECTION_ID).max(40)).min(1).max(200) });

// `custom` is a leftover of the time when some collections came from code: old documents may still carry it, it is ignored.
const docSchema = z.object({ id: z.string().regex(COLLECTION_ID).max(40), ...fields });

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");

/* ---------------------------------------------------------------- reading */

interface Saved {
  docs: Record<string, unknown>;
  order: string[];
}

function toSaved(docs: { id: string; data: () => Record<string, unknown> }[]): Saved {
  const saved: Saved = { docs: {}, order: [] };
  for (const d of docs) {
    if (d.id === ORDER_DOC) saved.order = Array.isArray(d.data().ids) ? (d.data().ids as string[]) : [];
    else saved.docs[d.id] = d.data();
  }
  return saved;
}

const validDoc = (raw: unknown): boolean => docSchema.safeParse({ hidden: false, ...(raw as object) }).success;

/**
 * Copies the starter collections into Firestore, once. A collection that already exists (the owner may have edited some
 * before this change) is kept; the missing ones are added at the end of the owner's order. The `seeded` mark on the
 * `_order` document makes this run only once, so a collection the owner deletes later never comes back.
 */
export async function seedStarterCollections(): Promise<Saved> {
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(col());
    const current = toSaved(snap.docs);
    if (snap.docs.some((d) => d.id === ORDER_DOC && d.data().seeded === true)) return current;
    const now = new Date().toISOString();
    const order = current.order.filter((id) => id in current.docs);
    for (const def of DEFAULT_COLLECTION_DEFS) {
      if (!(def.id in current.docs && validDoc(current.docs[def.id]))) {
        const doc: CollectionDoc = { ...def, hidden: false, updatedAt: now };
        tx.set(col().doc(def.id), doc);
        current.docs[def.id] = doc;
      }
      if (!order.includes(def.id)) order.push(def.id);
    }
    for (const id of Object.keys(current.docs)) if (!order.includes(id)) order.push(id);
    tx.set(col().doc(ORDER_DOC), { ids: order, seeded: true });
    return { docs: current.docs, order };
  });
}

async function readSavedFresh(): Promise<Saved> {
  const snap = await col().get();
  if (!snap.docs.some((d) => d.id === ORDER_DOC && d.data().seeded === true)) return seedStarterCollections();
  return toSaved(snap.docs);
}

const readSaved = unstable_cache(async () => readSavedFresh(), ["collection-docs-v2"], { tags: [COLLECTIONS_TAG], revalidate: CACHE_SECONDS });

type Merged = CollectionDef & { hidden: boolean };

/** The saved collections in the owner's order. A damaged saved copy is ignored (and logged). */
export function collectionsFromSaved(saved: Saved): Merged[] {
  const out: Merged[] = [];
  for (const [id, raw] of Object.entries(saved.docs)) {
    const parsed = docSchema.safeParse({ hidden: false, ...(raw as object) });
    if (!parsed.success || parsed.data.id !== id) {
      console.error(`[collections] the saved collection "${id}" is not valid and was ignored:`, parsed.success ? "id mismatch" : parsed.error.issues[0]?.message);
      continue;
    }
    const { hidden, ...def } = parsed.data as typeof parsed.data & { hidden: boolean };
    out.push({ ...(def as CollectionDef), hidden });
  }
  const placed = new Map(saved.order.map((id, i) => [id, i]));
  const rank = (id: string) => (placed.has(id) ? placed.get(id)! : 10_000);
  return out.sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
}

/** The collections the shop shows, in the owner's order (switched-off ones are left out). */
export async function getCollections(): Promise<Collection[]> {
  // the browser-only demo has no database: it shows the starter list
  if (!isBackendConfigured()) return DEFAULT_COLLECTIONS;
  // A failed read is thrown, not answered with the starter list: the platform then keeps the last good page.
  return collectionsFromSaved(await readSaved())
    .filter((c) => !c.hidden)
    .map(withCollectionPalette);
}

export function revalidateCollections(): void {
  revalidateTag(COLLECTIONS_TAG, { expire: 0 });
}

/* ---------------------------------------------------------------- admin */

export interface AdminCollection extends CollectionDef {
  hidden: boolean;
}

export async function collectionsForAdmin(): Promise<{ collections: AdminCollection[] }> {
  return { collections: collectionsFromSaved(await readSavedFresh()) };
}

async function writeOrder(ids: string[]): Promise<void> {
  // keeps the `seeded` mark, so the starter list is never copied in again
  await col().doc(ORDER_DOC).set({ ids, seeded: true });
}

const currentIds = async (): Promise<string[]> => collectionsFromSaved(await readSavedFresh()).map((c) => c.id);

export async function createCollection(input: z.infer<typeof collectionInputSchema>): Promise<AdminCollection> {
  const id = slug(input.name);
  if (!COLLECTION_ID.test(id)) throw new ApiError(422, "invalid", "Please check the highlighted fields.", { name: "Use letters or numbers in the name." });
  const ids = await currentIds();
  if (ids.includes(id)) throw new ApiError(409, "exists", "There is already a collection with that name.", { name: "There is already a collection with that name." });
  const { hidden = false, ...def } = input;
  const doc: CollectionDoc = { id, ...def, hidden, updatedAt: new Date().toISOString() } as CollectionDoc;
  await col().doc(id).create(doc);
  await writeOrder([...ids, id]);
  revalidateCollections();
  const { updatedAt: _u, ...rest } = doc;
  void _u;
  return { ...(rest as CollectionDef), hidden };
}

export async function updateCollection(id: string, patch: z.infer<typeof collectionPatchSchema>): Promise<void> {
  const current = collectionsFromSaved(await readSavedFresh()).find((c) => c.id === id);
  if (!current) throw new ApiError(404, "not-found", "That collection no longer exists.");
  const doc: CollectionDoc = { ...current, ...patch, id, updatedAt: new Date().toISOString() } as CollectionDoc;
  await col().doc(id).set(doc);
  revalidateCollections();
}

/** Deletes a collection. The toys in it stay on sale. */
export async function removeCollection(id: string): Promise<"deleted"> {
  const saved = await readSavedFresh();
  if (!(id in saved.docs)) throw new ApiError(404, "not-found", "That collection no longer exists.");
  await col().doc(id).delete();
  await writeOrder((await currentIds()).filter((x) => x !== id));
  revalidateCollections();
  return "deleted";
}

export async function reorderCollections(ids: string[]): Promise<void> {
  const now = await currentIds();
  if (ids.length !== now.length || new Set(ids).size !== ids.length || !ids.every((id) => now.includes(id))) {
    throw new ApiError(409, "changed", "The list of collections has changed since you opened this page. Reload it and try again.");
  }
  await writeOrder(ids);
  revalidateCollections();
}
