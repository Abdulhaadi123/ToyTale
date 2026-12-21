import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import * as z from "zod";
import { ART_KINDS } from "@/components/product/art/kinds";
import { DEFAULT_CATEGORIES, DEFAULT_CATEGORY_DEFS, withPalette, type Category, type CategoryDef } from "@/data/catalog/categories";
import { PAL } from "@/data/catalog/taxonomy";
import { CACHE_SECONDS } from "./cache";
import { db } from "./firebase/admin";
import { isBackendConfigured } from "./firebase/config";
import { ApiError } from "./http";
import { getSettings, saveSettings } from "./settings";

/**
 * The shop's categories. With Firebase on, Firestore (`categories/{id}`) is the only source: nothing is read from code.
 * The starter list in src/data/catalog/categories.ts is copied into Firestore once (see `seedStarterCategories`) and is
 * used directly only by the browser-only demo. A document called `_order` holds the order they are shown in (and the
 * `seeded` mark). Hiding a category is a store setting (hiddenCategories).
 */

export const CATEGORIES_TAG = "categories";
const ORDER_DOC = "_order";
const col = () => db().collection("categories");

interface CategoryDoc extends CategoryDef {
  updatedAt: string;
}

/* ---------------------------------------------------------------- what may be saved */

const text = (max: number) => z.string().trim().max(max);
export const CATEGORY_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ART = z.enum(ART_KINDS as unknown as [string, ...string[]]);
const PALETTE = z.enum(Object.keys(PAL) as [string, ...string[]]);

const fields = {
  name: text(60).min(2, "Give the category a name."),
  blurb: text(140).min(3, "Add one short line about it."),
  guide: z.tuple([text(700).min(1, "Write a first paragraph, or copy the short line."), text(700)]),
  art: ART,
  pal: PALETTE,
  tint: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #f5dc9a."),
};

export const categoryInputSchema = z.object(fields);
export const categoryPatchSchema = z.object(fields).partial().refine((v) => Object.keys(v).length > 0, "Nothing to change.");
export const categoryOrderSchema = z.object({ ids: z.array(z.string().regex(CATEGORY_ID).max(40)).min(1).max(200) });

// `custom` is a leftover of the time when some categories came from code: old documents may still carry it, it is ignored.
const docSchema = z.object({ id: z.string().regex(CATEGORY_ID).max(40), ...fields });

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

/**
 * Copies the starter categories into Firestore, once. A category that already exists (the owner may have edited some
 * before this change) is left alone; the missing ones are added at the end of the owner's order. The `seeded` mark on
 * the `_order` document makes this run only once, so a category the owner deletes later never comes back.
 */
export async function seedStarterCategories(): Promise<Saved> {
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(col());
    const current = toSaved(snap.docs);
    const marked = snap.docs.some((d) => d.id === ORDER_DOC && d.data().seeded === true);
    if (marked) return current;
    const now = new Date().toISOString();
    const order = current.order.filter((id) => id in current.docs);
    for (const def of DEFAULT_CATEGORY_DEFS) {
      const valid = def.id in current.docs && docSchema.safeParse(current.docs[def.id]).success;
      if (valid) {
        if (!order.includes(def.id)) order.push(def.id);
        continue;
      }
      const doc: CategoryDoc = { ...def, updatedAt: now };
      tx.set(col().doc(def.id), doc);
      current.docs[def.id] = doc;
      if (!order.includes(def.id)) order.push(def.id);
    }
    for (const id of Object.keys(current.docs)) if (!order.includes(id)) order.push(id);
    tx.set(col().doc(ORDER_DOC), { ids: order, seeded: true });
    return { docs: current.docs, order };
  });
}

async function readSavedFresh(): Promise<Saved> {
  const snap = await col().get();
  if (!snap.docs.some((d) => d.id === ORDER_DOC && d.data().seeded === true)) return seedStarterCategories();
  return toSaved(snap.docs);
}

const readSaved = unstable_cache(async () => readSavedFresh(), ["category-docs-v2"], { tags: [CATEGORIES_TAG], revalidate: CACHE_SECONDS });

/** The saved categories in the owner's order. A damaged saved copy is ignored (and logged). */
export function categoriesFromSaved(saved: Saved): CategoryDef[] {
  const defs: CategoryDef[] = [];
  for (const [id, raw] of Object.entries(saved.docs)) {
    const parsed = docSchema.safeParse(raw);
    if (!parsed.success || parsed.data.id !== id) {
      console.error(`[categories] the saved category "${id}" is not valid and was ignored:`, parsed.success ? "id mismatch" : parsed.error.issues[0]?.message);
      continue;
    }
    defs.push(parsed.data as CategoryDef);
  }
  const placed = new Map(saved.order.map((id, i) => [id, i]));
  const rank = (id: string) => (placed.has(id) ? placed.get(id)! : 10_000);
  return defs.sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
}

/** Every category, in the owner's order, ready for pages (hidden ones included: the settings say which are hidden). */
export async function getCategories(): Promise<Category[]> {
  // the browser-only demo has no database: it shows the starter list
  if (!isBackendConfigured()) return DEFAULT_CATEGORIES;
  // A failed read is thrown, not answered with the starter list: the platform then keeps the last good page.
  return categoriesFromSaved(await readSaved()).map(withPalette);
}

export function revalidateCategories(): void {
  revalidateTag(CATEGORIES_TAG, { expire: 0 });
}

/* ---------------------------------------------------------------- admin */

/** Which categories each toy is in (every product, shown or hidden), read fresh for the admin. */
async function toyCategories(): Promise<string[][]> {
  const snap = await db().collection("products").select("cats").get();
  return snap.docs.map((d) => ((d.data() as { cats?: string[] }).cats ?? []));
}

export interface AdminCategory extends CategoryDef {
  productCount: number;
}

export async function categoriesForAdmin(): Promise<{ categories: AdminCategory[]; hidden: string[] }> {
  const [saved, toys, settings] = await Promise.all([readSavedFresh(), toyCategories(), getSettings()]);
  const count = (id: string) => toys.filter((cats) => cats.includes(id)).length;
  return {
    categories: categoriesFromSaved(saved).map((d) => ({ ...d, productCount: count(d.id) })),
    hidden: settings.hiddenCategories,
  };
}

/** Throws a 422 for the first category id that does not exist (used when saving products and coupons). */
export async function assertKnownCategories(ids: readonly string[], field = "cats"): Promise<void> {
  const known = new Set((await getCategories()).map((c) => c.id));
  const bad = ids.find((id) => !known.has(id));
  if (bad) throw new ApiError(422, "invalid", "Please check the highlighted fields.", { [field]: `“${bad}” is not one of your categories.` });
}

async function writeOrder(ids: string[]): Promise<void> {
  // keeps the `seeded` mark, so the starter list is never copied in again
  await col().doc(ORDER_DOC).set({ ids, seeded: true });
}

const currentIds = async (): Promise<string[]> => categoriesFromSaved(await readSavedFresh()).map((d) => d.id);

export async function createCategory(input: z.infer<typeof categoryInputSchema>): Promise<AdminCategory> {
  const id = slug(input.name);
  if (!CATEGORY_ID.test(id)) throw new ApiError(422, "invalid", "Please check the highlighted fields.", { name: "Use letters or numbers in the name." });
  const ids = await currentIds();
  if (ids.includes(id)) throw new ApiError(409, "exists", "There is already a category with that name.", { name: "There is already a category with that name." });
  const doc: CategoryDoc = { id, ...input, updatedAt: new Date().toISOString() } as CategoryDoc;
  await col().doc(id).create(doc);
  await writeOrder([...ids, id]);
  revalidateCategories();
  const { updatedAt: _at, ...def } = doc;
  void _at;
  return { ...(def as CategoryDef), productCount: 0 };
}

export async function updateCategory(id: string, patch: z.infer<typeof categoryPatchSchema>): Promise<void> {
  const current = categoriesFromSaved(await readSavedFresh()).find((d) => d.id === id);
  if (!current) throw new ApiError(404, "not-found", "That category no longer exists.");
  const doc: CategoryDoc = { ...current, ...patch, id, updatedAt: new Date().toISOString() } as CategoryDoc;
  await col().doc(id).set(doc);
  revalidateCategories();
}

/** Deletes a category, only when no toy is in it. */
export async function removeCategory(id: string): Promise<"deleted"> {
  const saved = await readSavedFresh();
  if (!(id in saved.docs)) throw new ApiError(404, "not-found", "That category no longer exists.");
  const using = (await toyCategories()).filter((cats) => cats.includes(id)).length;
  if (using > 0) {
    throw new ApiError(409, "in-use", `${using} ${using === 1 ? "toy is" : "toys are"} still in this category. Move ${using === 1 ? "it" : "them"} to another category first, then delete this one.`);
  }
  await col().doc(id).delete();
  await writeOrder((await currentIds()).filter((x) => x !== id));
  // it may have been hidden: tidy that up so the hidden list holds only categories that exist
  const settings = await getSettings();
  if (settings.hiddenCategories.includes(id)) await saveSettings({ hiddenCategories: settings.hiddenCategories.filter((x) => x !== id) });
  revalidateCategories();
  return "deleted";
}

export async function reorderCategories(ids: string[]): Promise<void> {
  const now = await currentIds();
  if (ids.length !== now.length || new Set(ids).size !== ids.length || !ids.every((id) => now.includes(id))) {
    throw new ApiError(409, "changed", "The list of categories has changed since you opened this page. Reload it and try again.");
  }
  await writeOrder(ids);
  revalidateCategories();
}
