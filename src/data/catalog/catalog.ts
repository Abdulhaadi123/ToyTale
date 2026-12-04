import type { CategoryId } from "./categories";
import { COLLECTIONS } from "./collections";
import type { ProductSummary } from "./types";

/**
 * The shop's products as one object, with the lookups pages need. The products themselves come from Firestore
 * (or, in the demo, from the starter catalogue); this file only organises them, so it is safe for the browser.
 */
export interface Catalog {
  products: ProductSummary[];
  byId: Record<string, ProductSummary>;
  bySlug: Record<string, ProductSummary>;
  inCategory: (id: CategoryId) => ProductSummary[];
  inCollection: (id: string) => ProductSummary[];
  /** The products that exist, in the order asked for (unknown ids are skipped). */
  pick: (ids: readonly string[]) => ProductSummary[];
}

export function makeCatalog(products: ProductSummary[]): Catalog {
  const byId: Record<string, ProductSummary> = {};
  const bySlug: Record<string, ProductSummary> = {};
  for (const p of products) {
    byId[p.id] = p;
    bySlug[p.slug] = p;
  }
  const pick = (ids: readonly string[]) => ids.map((id) => byId[id]).filter((p): p is ProductSummary => !!p);
  return {
    products,
    byId,
    bySlug,
    inCategory: (id) => products.filter((p) => p.categories.includes(id)),
    inCollection: (id) => {
      const c = COLLECTIONS.find((x) => x.id === id);
      return c ? pick(c.productIds) : [];
    },
    pick,
  };
}
