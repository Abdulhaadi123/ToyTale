import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { makeCatalog, type Catalog } from "@/data/catalog/catalog";
import { PRODUCTS, PRODUCT_BY_SLUG, getProductDetail } from "@/data/catalog/build";
import { toyById } from "@/data/toys";
import { docToDetail, docToSummary, type ProductDoc } from "@/data/catalog/doc";
import type { ProductDetail, ProductSummary } from "@/data/catalog/types";
import { CACHE_SECONDS } from "./cache";
import { getCategories } from "./categories";
import { getCollections } from "./collections";
import { db } from "./firebase/admin";
import { isBackendConfigured } from "./firebase/config";

export const CATALOG_TAG = "catalog";

/**
 * The six made-up "story toys" (rocket, circuit console, orbit board, coder, cube, rainbow) of the original storybook
 * were never real products. The shop no longer shows, finds or sells them, whatever is stored in the database.
 */
const isMadeUp = (id: string): boolean => !!toyById(id);

export { CACHE_SECONDS } from "./cache";

/** Every product document, newest first. Cached for five minutes and refreshed the moment the admin saves anything. */
const readDocs = unstable_cache(
  async (): Promise<ProductDoc[]> => {
    const snap = await db().collection("products").get();
    return snap.docs.map((d) => d.data() as ProductDoc).sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : a.name.localeCompare(b.name)));
  },
  ["catalog-docs-v1"],
  { tags: [CATALOG_TAG], revalidate: CACHE_SECONDS }
);

/**
 * The products stored in Firestore, or null when the starter catalogue (code) should be used instead: only when Firebase
 * is off (the demo). A live shop shows exactly what is in its database, even when that is nothing yet, and a failed
 * read is thrown rather than hidden behind made-up toys that nobody could buy: the platform then keeps serving the
 * last good page (or the build stops) instead of caching the sample catalogue as if it were the shop.
 */
export async function storedProducts(): Promise<ProductDoc[] | null> {
  if (!isBackendConfigured()) return null;
  return readDocs();
}

/** What the shop shows: published products only. */
export async function getCatalog(): Promise<Catalog> {
  const [docs, categories, collections] = await Promise.all([storedProducts(), getCategories(), getCollections()]);
  // which collections a toy is in follows the owner's collections, not the ones written in code
  const inSets = (list: ProductSummary[]) => list.map((p) => ({ ...p, collections: collections.filter((c) => c.productIds.includes(p.id)).map((c) => c.id) }));
  if (!docs) return makeCatalog(inSets(PRODUCTS.filter((p) => !isMadeUp(p.id))), categories, collections);
  const now = Date.now();
  const shown = docs.filter((d) => d.published && !isMadeUp(d.id)).map((d) => docToSummary(d, now));
  return makeCatalog(inSets(shown), categories, collections);
}

export interface ProductPage {
  summary: ProductSummary;
  detail: ProductDetail;
}

/** One product page's data by slug (null when there is no such published product). */
export async function getProductPage(slug: string): Promise<ProductPage | null> {
  const docs = await storedProducts();
  if (!docs) {
    const summary = PRODUCT_BY_SLUG[slug];
    const detail = getProductDetail(slug);
    return summary && detail && !isMadeUp(summary.id) ? { summary, detail } : null;
  }
  const doc = docs.find((d) => d.slug === slug && d.published && !isMadeUp(d.id));
  if (!doc) return null;
  const now = Date.now();
  return { summary: docToSummary(doc, now), detail: docToDetail(doc, now) };
}

/** Everything in the admin's product list, hidden products included. Empty until the starter products are imported. */
export async function adminProducts(): Promise<ProductDoc[]> {
  return (await storedProducts()) ?? [];
}

/** Everything that shows products, stock, prices or offers is rebuilt after this. */
export function revalidateCatalog(): void {
  revalidateTag(CATALOG_TAG, { expire: 0 });
  revalidateTag("coupons", { expire: 0 });
}
