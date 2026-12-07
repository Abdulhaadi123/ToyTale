import "server-only";
import * as z from "zod";
import type { ProductDoc } from "@/data/catalog/doc";
import { kebab } from "@/data/catalog/summarise";
import { BRANDS, PAL, PURPOSES, SKILLS } from "@/data/catalog/taxonomy";
import { ART_KINDS } from "@/components/product/art/kinds";
import { toyById } from "@/data/toys";
import { CATEGORY_ID, assertKnownCategories } from "./categories";
import { isCloudinaryImage } from "./cloudinary";
import { db } from "./firebase/admin";
import { getFirebaseConfig } from "./firebase/config";
import { ApiError } from "./http";

/** The six ToyTale story toys power the Characters, Play Room and Picture Book pages, so they can be edited but never hidden or deleted. */
export const isStoryToy = (id: string): boolean => !!toyById(id);

/* ---------------------------------------------------------------- validation */

const ids = <T extends readonly string[]>(list: T) => z.enum(list as unknown as [string, ...string[]]);
const word = z.string().trim().regex(/^[a-z0-9-]{1,24}$/, "Use lower-case letters, numbers and dashes.");
const int = (min: number, max: number) => z.number().int().min(min).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal("").transform(() => undefined));

/** Product pictures: the site's own /images folder, this shop's Cloudinary account, or this project's Firebase Storage bucket. Nothing else. */
export function isAllowedImage(src: string): boolean {
  if (src.startsWith("/images/") && !src.includes("..") && !src.includes("//")) return true;
  if (isCloudinaryImage(src)) return true;
  try {
    const u = new URL(src);
    const bucket = getFirebaseConfig()?.storageBucket;
    if (bucket && u.protocol === "https:" && !u.pathname.includes("..")) {
      if (u.hostname === "firebasestorage.googleapis.com" && u.pathname.startsWith(`/v0/b/${bucket}/o/`)) return true;
      if (u.hostname === "storage.googleapis.com" && u.pathname.startsWith(`/${bucket}/`)) return true;
    }
    const emulator = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
    return !!emulator && u.host === emulator;
  } catch {
    return false;
  }
}

const variantOption = z.object({
  id: word,
  label: z.string().trim().min(1).max(40),
  swatch: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  priceDelta: int(-1_000_000, 1_000_000).optional(),
  stock: int(0, 100_000).optional(),
  palette: z.object({ a: z.string(), b: z.string(), c: z.string() }).optional(),
});
const variants = z
  .object({ id: word, label: z.string().trim().min(1).max(30), options: z.array(variantOption).min(2).max(12) })
  .refine((v) => new Set(v.options.map((o) => o.id)).size === v.options.length, "Each option needs its own short name.");

export const productInputSchema = z
  .object({
    name: z.string().trim().min(3, "Please enter a product name.").max(120),
    tag: z.string().trim().min(3, "Add a short line that describes it.").max(160),
    brand: ids(BRANDS.map((b) => b.id)),
    cats: z.array(z.string().regex(CATEGORY_ID).max(40)).min(1, "Choose at least one category.").max(6),
    age: z.tuple([z.number().min(0).max(16), z.number().min(0).max(16)]).refine(([a, b]) => b > a, "The top age must be above the bottom age."),
    price: int(1, 10_000_000),
    sale: int(1, 10_000_000).nullish(),
    stock: int(0, 100_000),
    skills: z.array(ids(SKILLS.map((s) => s.id))).max(9),
    purposes: z.array(ids(PURPOSES.map((p) => p.id))).max(9),
    desc: z.string().trim().min(20, "Write at least a sentence or two.").max(4000),
    box: z.array(z.string().trim().min(1).max(160)).max(30),
    mat: z.string().trim().min(2, "Say what it is made of.").max(120),
    dims: optionalText(80),
    weight: optionalText(40),
    pcs: optionalText(80),
    power: optionalText(80),
    variants: variants.nullish(),
    photo: z
      .object({
        src: z.string().trim().refine(isAllowedImage, "That picture address isn't allowed."),
        focus: z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100), zoom: z.number().min(1).max(3) }).default({ x: 50, y: 50, zoom: 1.2 }),
      })
      .nullish(),
    art: ids(ART_KINDS).optional(),
    pal: ids(Object.keys(PAL)).optional(),
    trending: z.boolean().default(false),
    bestseller: z.boolean().default(false),
    published: z.boolean().default(true),
    /** only used when creating; the address of the page is fixed afterwards */
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lower-case letters, numbers and dashes.").max(80).optional(),
  })
  .refine((v) => v.sale == null || v.sale < v.price, { message: "A sale price must be lower than the price.", path: ["sale"] });
export type ProductInput = z.infer<typeof productInputSchema>;

/** Small changes from the products and inventory tables. */
export const productQuickSchema = z
  .object({ stock: int(0, 100_000), published: z.boolean(), price: int(1, 10_000_000), sale: int(1, 10_000_000).nullable() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to change.");
export type ProductQuick = z.infer<typeof productQuickSchema>;

/* -------------------------------------------------------------------- writes */

const products = () => db().collection("products");
const today = () => new Date().toISOString().slice(0, 10);

function toDoc(input: ProductInput, existing: ProductDoc | null, id: string, slug: string, sku: string): ProductDoc {
  const now = new Date().toISOString();
  const { slug: _slug, bestseller, sale, photo, variants: v, art, pal, ...rest } = input;
  void _slug;
  const prevPop = existing?.pop ?? 40;
  // keep each existing variant's colour palette (the admin form doesn't edit those)
  const mergedVariants = v
    ? { ...v, options: v.options.map((o) => ({ ...(existing?.variants?.options.find((x) => x.id === o.id)?.palette ? { palette: existing.variants.options.find((x) => x.id === o.id)!.palette } : {}), ...o })) }
    : undefined;
  return {
    ...(existing ?? {}),
    ...rest,
    id,
    slug,
    sku,
    age: input.age,
    sale: sale ?? undefined,
    variants: mergedVariants,
    photo: photo ?? undefined,
    art: art ?? existing?.art ?? "blocks",
    pal: pal ?? existing?.pal ?? "sunrise",
    // popularity only moves when the "bestseller" switch is changed, so an ordinary save never reorders the shop
    pop: bestseller === prevPop >= 85 ? prevPop : bestseller ? Math.max(prevPop, 90) : Math.min(prevPop, 60),
    rating: existing?.rating ?? 0,
    reviews: existing?.reviews ?? 0,
    createdAt: existing?.createdAt ?? today(),
    updatedAt: now,
  } as ProductDoc;
}

export async function getProductDoc(id: string): Promise<ProductDoc | null> {
  const snap = await products().doc(id).get();
  return snap.exists ? (snap.data() as ProductDoc) : null;
}

async function uniqueSlug(base: string, ignoreId?: string): Promise<string> {
  const root = kebab(base) || "toy";
  for (let n = 0; n < 50; n++) {
    const candidate = n === 0 ? root : `${root}-${n + 1}`;
    const clash = await products().where("slug", "==", candidate).limit(1).get();
    if (clash.empty || clash.docs[0].id === ignoreId) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

async function nextSku(): Promise<string> {
  const ref = db().collection("counters").doc("sku");
  const n = await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const next = ((snap.data()?.value as number | undefined) ?? 1200) + 1;
    tx.set(ref, { value: next });
    return next;
  });
  return `TT-${n}`;
}

export async function createProduct(input: ProductInput): Promise<ProductDoc> {
  await assertKnownCategories(input.cats);
  const slug = await uniqueSlug(input.slug ?? input.name);
  const id = `p-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const doc = toDoc(input, null, id, slug, await nextSku());
  await products().doc(id).set(doc);
  return doc;
}

export async function updateProduct(id: string, input: ProductInput): Promise<ProductDoc> {
  await assertKnownCategories(input.cats);
  const existing = await getProductDoc(id);
  if (!existing) throw new ApiError(404, "not-found", "That product no longer exists.");
  if (isStoryToy(id) && !input.published) throw new ApiError(409, "locked", "This toy is part of the ToyTale story pages, so it can't be hidden. You can still change its price and stock.");
  const doc = toDoc(input, existing, id, existing.slug, existing.sku);
  await products().doc(id).set(doc);
  return doc;
}

export async function quickUpdateProduct(id: string, change: ProductQuick): Promise<ProductDoc> {
  const existing = await getProductDoc(id);
  if (!existing) throw new ApiError(404, "not-found", "That product no longer exists.");
  if (change.published === false && isStoryToy(id)) throw new ApiError(409, "locked", "This toy is part of the ToyTale story pages, so it can't be hidden.");
  const price = change.price ?? existing.price;
  const sale = change.sale === undefined ? existing.sale : (change.sale ?? undefined);
  if (sale !== undefined && sale >= price) throw new ApiError(422, "invalid", "A sale price must be lower than the price.", { sale: "A sale price must be lower than the price." });
  const next: ProductDoc = {
    ...existing,
    ...(change.stock !== undefined ? { stock: change.stock } : {}),
    ...(change.published !== undefined ? { published: change.published } : {}),
    price,
    sale,
    updatedAt: new Date().toISOString(),
  };
  await products().doc(id).set(next);
  return next;
}

export async function deleteProduct(id: string): Promise<void> {
  if (isStoryToy(id)) throw new ApiError(409, "locked", "This toy is part of the ToyTale story pages, so it can't be deleted. You can change its price and stock instead.");
  const existing = await getProductDoc(id);
  if (!existing) throw new ApiError(404, "not-found", "That product no longer exists.");
  await products().doc(id).delete();
}
