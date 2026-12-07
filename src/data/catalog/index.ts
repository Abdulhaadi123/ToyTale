export * from "./types";
export * from "./taxonomy";
export * from "./categories";
export { COLLECTIONS, type Collection } from "./collections";
export {
  PRODUCTS,
  PRODUCT_BY_ID,
  PRODUCT_BY_SLUG,
  getProductDetail,
  getAllDetails,
  validateCatalog,
} from "./build";

import { PRODUCTS, PRODUCT_BY_ID } from "./build";
import { BRANDS } from "./taxonomy";
import { COLLECTIONS } from "./collections";
import type { CategoryId } from "./categories";
import type { ProductSummary } from "./types";

export const getProduct = (id: string): ProductSummary | undefined => PRODUCT_BY_ID[id];
export const collectionById = (id: string) => COLLECTIONS.find((c) => c.id === id);

export const productsInCategory = (id: CategoryId): ProductSummary[] =>
  PRODUCTS.filter((p) => p.categories.includes(id));

export const productsInCollection = (id: string): ProductSummary[] => {
  const c = collectionById(id);
  return c ? c.productIds.map((pid) => PRODUCT_BY_ID[pid]).filter(Boolean) : [];
};

/** The price a customer pays right now for one unit (sale price when there is one). */
export const unitPrice = (p: Pick<ProductSummary, "price" | "salePrice">, delta = 0) =>
  (p.salePrice ?? p.price) + delta;

export const discountPercent = (p: Pick<ProductSummary, "price" | "salePrice">) =>
  p.salePrice ? Math.round(((p.price - p.salePrice) / p.price) * 100) : 0;

/** The catalog entry for one of the story toys (they share ids with the toys in data/toys.ts). */
export const productOf = (toy: { id: string }): ProductSummary => PRODUCT_BY_ID[toy.id];

export const brandName = (id: string) => BRANDS.find((b) => b.id === id)?.name ?? id;
