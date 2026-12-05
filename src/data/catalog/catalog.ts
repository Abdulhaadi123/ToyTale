import { DEFAULT_CATEGORIES, type Category, type CategoryId } from "./categories";
import { DEFAULT_COLLECTIONS, type Collection } from "./collections";
import type { ProductSummary } from "./types";

/**
 * The shop's products as one object, with the lookups pages need. The products themselves come from Firestore
 * (or, in the demo, from the starter catalogue); this file only organises them, so it is safe for the browser.
 */
export interface Catalog {
  products: ProductSummary[];
  /** every category, in the order the owner set (hidden ones included: the settings say which are hidden) */
  categories: Category[];
  categoryById: (id: string) => Category | undefined;
  /** the collections that are shown, in the owner's order */
  collections: Collection[];
  collectionById: (id: string) => Collection | undefined;
  byId: Record<string, ProductSummary>;
  bySlug: Record<string, ProductSummary>;
  inCategory: (id: CategoryId) => ProductSummary[];
  inCollection: (id: string) => ProductSummary[];
  /** The products that exist, in the order asked for (unknown ids are skipped). */
  pick: (ids: readonly string[]) => ProductSummary[];
}

export function makeCatalog(products: ProductSummary[], categories: Category[] = DEFAULT_CATEGORIES, collections: Collection[] = DEFAULT_COLLECTIONS): Catalog {
  const byId: Record<string, ProductSummary> = {};
  const bySlug: Record<string, ProductSummary> = {};
  for (const p of products) {
    byId[p.id] = p;
    bySlug[p.slug] = p;
  }
  const pick = (ids: readonly string[]) => ids.map((id) => byId[id]).filter((p): p is ProductSummary => !!p);
  const categoryIndex = new Map(categories.map((c) => [c.id, c]));
  const collectionIndex = new Map(collections.map((c) => [c.id, c]));
  return {
    products,
    categories,
    categoryById: (id) => categoryIndex.get(id),
    collections,
    collectionById: (id) => collectionIndex.get(id),
    byId,
    bySlug,
    inCategory: (id) => products.filter((p) => p.categories.includes(id)),
    inCollection: (id) => {
      const c = collectionIndex.get(id);
      return c ? pick(c.productIds) : [];
    },
    pick,
  };
}
