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
 * The shop's categories. The ones that come with the shop are in code (src/data/catalog/categories.ts); the owner's
 * changes live in Firestore (`categories/{id}`): an edited copy of a shipped category, or a brand-new one. A document
 * called `_order` holds the order they are shown in. Hiding a category is a store setting (hiddenCategories).
 */

export const CATEGORIES_TAG = "categories";
const ORDER_DOC = "_order";
const col = () => db().collection("categories");

interface CategoryDoc extends CategoryDef {
  /** true for a category the owner made; false for an edited copy of one that comes with the shop */
  custom: boolean;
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

const docSchema = z.object({ id: z.string().regex(CATEGORY_ID).max(40), ...fields, custom: z.boolean(), updatedAt: z.string() });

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

const readSaved = unstable_cache(async () => readSavedFresh(), ["category-docs-v1"], { tags: [CATEGORIES_TAG], revalidate: CACHE_SECONDS });

/** The shipped categories with the owner's edits and additions on top, in the owner's order. A damaged saved copy is ignored. */
export function mergeCategories(saved: Saved): CategoryDef[] {
  const byId = new Map<string, CategoryDef>(DEFAULT_CATEGORY_DEFS.map((d) => [d.id, d]));
  const custom = new Set<string>();
  for (const [id, raw] of Object.entries(saved.docs)) {
    const parsed = docSchema.safeParse(raw);
    if (!parsed.success || parsed.data.id !== id) {
      console.error(`[categories] the saved category "${id}" is not valid and was ignored:`, parsed.success ? "id mismatch" : parsed.error.issues[0]?.message);
      continue;
    }
    const { custom: isCustom, updatedAt: _at, ...def } = parsed.data;
    void _at;
    byId.set(id, def as CategoryDef);
    if (isCustom) custom.add(id);
  }
  const shipped = new Map(DEFAULT_CATEGORY_DEFS.map((d, i) => [d.id, i]));
  const placed = new Map(saved.order.map((id, i) => [id, i]));
  const rank = (id: string) => (placed.has(id) ? placed.get(id)! : 10_000 + (shipped.get(id) ?? 5_000));
  return [...byId.values()].sort((a, b) => rank(a.id) - rank(b.id));
}

/** Every category, in the owner's order, ready for pages (hidden ones included: the settings say which are hidden). */
export async function getCategories(): Promise<Category[]> {
  if (!isBackendConfigured()) return DEFAULT_CATEGORIES;
  try {
    return mergeCategories(await readSaved()).map(withPalette);
  } catch (e) {
    console.error("[categories] could not read the saved categories; using the shipped ones:", e);
    return DEFAULT_CATEGORIES;
  }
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
  /** made by the owner (it can be deleted); the shipped ones can be hidden or put back to normal instead */
  custom: boolean;
  /** a shipped category the owner has edited */
  modified: boolean;
  productCount: number;
}

export async function categoriesForAdmin(): Promise<{ categories: AdminCategory[]; hidden: string[] }> {
  const [saved, toys, settings] = await Promise.all([readSavedFresh(), toyCategories(), getSettings()]);
  const defs = mergeCategories(saved);
  const customIds = new Set(Object.entries(saved.docs).filter(([, d]) => (d as { custom?: boolean }).custom === true).map(([id]) => id));
  const count = (id: string) => toys.filter((cats) => cats.includes(id)).length;
  return {
    categories: defs.map((d) => ({ ...d, custom: customIds.has(d.id), modified: !customIds.has(d.id) && d.id in saved.docs, productCount: count(d.id) })),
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
  await col().doc(ORDER_DOC).set({ ids });
}

const currentIds = async (): Promise<string[]> => mergeCategories(await readSavedFresh()).map((d) => d.id);

export async function createCategory(input: z.infer<typeof categoryInputSchema>): Promise<AdminCategory> {
  const id = slug(input.name);
  if (!CATEGORY_ID.test(id)) throw new ApiError(422, "invalid", "Please check the highlighted fields.", { name: "Use letters or numbers in the name." });
  const ids = await currentIds();
  if (ids.includes(id)) throw new ApiError(409, "exists", "There is already a category with that name.", { name: "There is already a category with that name." });
  const doc: CategoryDoc = { id, ...input, custom: true, updatedAt: new Date().toISOString() } as CategoryDoc;
  await col().doc(id).create(doc);
  await writeOrder([...ids, id]);
  revalidateCategories();
  return { ...(doc as CategoryDef), custom: true, modified: false, productCount: 0 };
}

export async function updateCategory(id: string, patch: z.infer<typeof categoryPatchSchema>): Promise<void> {
  const saved = await readSavedFresh();
  const current = mergeCategories(saved).find((d) => d.id === id);
  if (!current) throw new ApiError(404, "not-found", "That category no longer exists.");
  const isCustom = (saved.docs[id] as { custom?: boolean } | undefined)?.custom === true;
  const doc: CategoryDoc = { ...current, ...patch, id, custom: isCustom, updatedAt: new Date().toISOString() } as CategoryDoc;
  await col().doc(id).set(doc);
  revalidateCategories();
}

/** A category the owner made is deleted (only when no toy is in it); a shipped one that was edited goes back to normal. */
export async function removeCategory(id: string): Promise<"deleted" | "reset"> {
  const saved = await readSavedFresh();
  const raw = saved.docs[id] as { custom?: boolean } | undefined;
  const shipped = DEFAULT_CATEGORY_DEFS.some((d) => d.id === id);
  if (!raw && !shipped) throw new ApiError(404, "not-found", "That category no longer exists.");
  if (shipped) {
    if (!raw) throw new ApiError(409, "built-in", "That category comes with the shop. You can hide it instead.");
    await col().doc(id).delete();
    revalidateCategories();
    return "reset";
  }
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
