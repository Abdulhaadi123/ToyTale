export * from "./types";
export * from "./taxonomy";
export * from "./categories";
export { COLLECTIONS, type Collection } from "./collections";
export { makeCatalog, type Catalog } from "./catalog";

import { BRANDS } from "./taxonomy";
import { COLLECTIONS } from "./collections";
import type { ProductSummary } from "./types";

/*
 * The products themselves are NOT exported from here any more: they come from Firestore (or the starter catalogue in the
 * demo) and reach pages through the server (`getCatalog()` in src/server/catalog.ts) and the browser through
 * `useCatalog()`. This file keeps only what does not depend on which products exist.
 */
export const collectionById = (id: string) => COLLECTIONS.find((c) => c.id === id);

/** The price a customer pays right now for one unit (sale price when there is one). */
export const unitPrice = (p: Pick<ProductSummary, "price" | "salePrice">, delta = 0) =>
  (p.salePrice ?? p.price) + delta;

export const discountPercent = (p: Pick<ProductSummary, "price" | "salePrice">) =>
  p.salePrice ? Math.round(((p.price - p.salePrice) / p.price) * 100) : 0;

export const brandName = (id: string) => BRANDS.find((b) => b.id === id)?.name ?? id;
