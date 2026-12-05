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
 * The shop's collections: hand-picked sets of toys ("The Builders", "Birthday Gift Guide"...). The ones that come with the
 * shop are in code (src/data/catalog/collections.ts); the owner's changes live in Firestore (`collections/{id}`): an
 * edited copy of a shipped collection, or a new one. A document called `_order` holds the order they are shown in.
 */

export const COLLECTIONS_TAG = "collections";
const ORDER_DOC = "_order";
const col = () => db().collection("collections");

interface CollectionDoc extends CollectionDef {
  /** true for a collection the owner made; false for an edited copy of one that comes with the shop */
  custom: boolean;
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

const docSchema = z.object({ id: z.string().regex(COLLECTION_ID).max(40), ...fields, custom: z.boolean(), updatedAt: z.string() });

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

async function readSavedFresh(): Promise<Saved> {
  const snap = await col().get();
  const docs: Record<string, unknown> = {};
  let order: string[] = [];
  for (const d of snap.docs) {
    if (d.id === ORDER_DOC) order = Array.isArray(d.data().ids) ? (d.data().ids as string[]) : [];
    else docs[d.id] = d.data();
  }
  return { docs, order };
}

const readSaved = unstable_cache(async () => readSavedFresh(), ["collection-docs-v1"], { tags: [COLLECTIONS_TAG], revalidate: CACHE_SECONDS });

type Merged = CollectionDef & { hidden: boolean };

/** The shipped collections with the owner's edits and additions on top, in the owner's order. A damaged saved copy is ignored. */
export function mergeCollections(saved: Saved): Merged[] {
  const byId = new Map<string, Merged>(DEFAULT_COLLECTION_DEFS.map((d) => [d.id, { ...d, hidden: false }]));
  for (const [id, raw] of Object.entries(saved.docs)) {
    const parsed = docSchema.safeParse({ hidden: false, ...(raw as object) });
    if (!parsed.success || parsed.data.id !== id) {
      console.error(`[collections] the saved collection "${id}" is not valid and was ignored:`, parsed.success ? "id mismatch" : parsed.error.issues[0]?.message);
      continue;
    }
    const { custom: _custom, updatedAt: _at, hidden, ...def } = parsed.data as typeof parsed.data & { hidden: boolean };
    void _custom;
    void _at;
    byId.set(id, { ...(def as CollectionDef), hidden });
  }
  const shipped = new Map(DEFAULT_COLLECTION_DEFS.map((d, i) => [d.id, i]));
  const placed = new Map(saved.order.map((id, i) => [id, i]));
  const rank = (id: string) => (placed.has(id) ? placed.get(id)! : 10_000 + (shipped.get(id) ?? 5_000));
  return [...byId.values()].sort((a, b) => rank(a.id) - rank(b.id));
}

/** The collections the shop shows, in the owner's order (switched-off ones are left out). */
export async function getCollections(): Promise<Collection[]> {
  if (!isBackendConfigured()) return DEFAULT_COLLECTIONS;
  try {
    return mergeCollections(await readSaved())
      .filter((c) => !c.hidden)
      .map(withCollectionPalette);
  } catch (e) {
    console.error("[collections] could not read the saved collections; using the shipped ones:", e);
    return DEFAULT_COLLECTIONS;
  }
}

export function revalidateCollections(): void {
  revalidateTag(COLLECTIONS_TAG, { expire: 0 });
}

/* ---------------------------------------------------------------- admin */

export interface AdminCollection extends CollectionDef {
  hidden: boolean;
  /** made by the owner (it can be deleted); the shipped ones can be hidden or put back to normal instead */
  custom: boolean;
  /** a shipped collection the owner has changed (other than switching it off) */
  modified: boolean;
}

const sameAsShipped = (c: Merged): boolean => {
  const d = DEFAULT_COLLECTION_DEFS.find((x) => x.id === c.id);
  if (!d) return false;
  const keys: (keyof CollectionDef)[] = ["name", "kicker", "blurb", "storyLine", "art", "pal", "tint", "productIds"];
  return keys.every((k) => JSON.stringify(c[k]) === JSON.stringify(d[k]));
};

export async function collectionsForAdmin(): Promise<{ collections: AdminCollection[] }> {
  const saved = await readSavedFresh();
  const customIds = new Set(Object.entries(saved.docs).filter(([, d]) => (d as { custom?: boolean }).custom === true).map(([id]) => id));
  return {
    collections: mergeCollections(saved).map((c) => ({ ...c, custom: customIds.has(c.id), modified: !customIds.has(c.id) && c.id in saved.docs && !sameAsShipped(c) })),
  };
}

async function writeOrder(ids: string[]): Promise<void> {
  await col().doc(ORDER_DOC).set({ ids });
}

const currentIds = async (): Promise<string[]> => mergeCollections(await readSavedFresh()).map((c) => c.id);

export async function createCollection(input: z.infer<typeof collectionInputSchema>): Promise<AdminCollection> {
  const id = slug(input.name);
  if (!COLLECTION_ID.test(id)) throw new ApiError(422, "invalid", "Please check the highlighted fields.", { name: "Use letters or numbers in the name." });
  const ids = await currentIds();
  if (ids.includes(id)) throw new ApiError(409, "exists", "There is already a collection with that name.", { name: "There is already a collection with that name." });
  const { hidden = false, ...def } = input;
  const doc: CollectionDoc = { id, ...def, hidden, custom: true, updatedAt: new Date().toISOString() } as CollectionDoc;
  await col().doc(id).create(doc);
  await writeOrder([...ids, id]);
  revalidateCollections();
  const { custom: _c, updatedAt: _u, ...rest } = doc;
  void _c;
  void _u;
  return { ...(rest as CollectionDef), hidden, custom: true, modified: false };
}

export async function updateCollection(id: string, patch: z.infer<typeof collectionPatchSchema>): Promise<void> {
  const saved = await readSavedFresh();
  const current = mergeCollections(saved).find((c) => c.id === id);
  if (!current) throw new ApiError(404, "not-found", "That collection no longer exists.");
  const isCustom = (saved.docs[id] as { custom?: boolean } | undefined)?.custom === true;
  const doc: CollectionDoc = { ...current, ...patch, id, custom: isCustom, updatedAt: new Date().toISOString() } as CollectionDoc;
  await col().doc(id).set(doc);
  revalidateCollections();
}

/** A collection the owner made is deleted; a shipped one the owner changed (or switched off) goes back to normal. */
export async function removeCollection(id: string): Promise<"deleted" | "reset"> {
  const saved = await readSavedFresh();
  const raw = saved.docs[id] as { custom?: boolean } | undefined;
  const shipped = DEFAULT_COLLECTION_DEFS.some((d) => d.id === id);
  if (!raw && !shipped) throw new ApiError(404, "not-found", "That collection no longer exists.");
  if (shipped) {
    if (!raw) throw new ApiError(409, "built-in", "That collection comes with the shop. You can switch it off instead.");
    await col().doc(id).delete();
    revalidateCollections();
    return "reset";
  }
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
