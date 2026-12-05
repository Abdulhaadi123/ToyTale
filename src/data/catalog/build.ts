import { DEFAULT_CATEGORIES } from "./categories";
import { DEFAULT_COLLECTIONS } from "./collections";
import { DEFS_A } from "./defs-a";
import { DEFS_B } from "./defs-b";
import { DEFS_C } from "./defs-c";
import { DEFS_D } from "./defs-d";
import { HERO_DEFS } from "./defs-hero";
import { detailFor, kebab, summariseDef } from "./summarise";
import type { ProductDef, ProductDetail, ProductSummary } from "./types";

/**
 * The starter catalogue, as written in code. It is the demo's catalogue, the source of the one-time import into
 * Firestore, and the fallback while Firestore is still empty. The live shop reads Firestore (see src/server/catalog.ts).
 * Only server code and the import script should import this file: it holds all the starter product data.
 */
export const SEED_DEFS: readonly ProductDef[] = [...HERO_DEFS, ...DEFS_A, ...DEFS_B, ...DEFS_C, ...DEFS_D];

export const PRODUCTS: ProductSummary[] = SEED_DEFS.map((d) => summariseDef(d));
export const PRODUCT_BY_ID: Record<string, ProductSummary> = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
export const PRODUCT_BY_SLUG: Record<string, ProductSummary> = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]));

export function toDetail(d: ProductDef, index: number): ProductDetail {
  return detailFor(d, PRODUCT_BY_ID[d.id], `TT-${1001 + index}`);
}

/** Full product page content for the starter catalogue. */
export function getProductDetail(slug: string): ProductDetail | undefined {
  const i = SEED_DEFS.findIndex((d) => (d.slug ?? kebab(d.name)) === slug);
  return i < 0 ? undefined : toDetail(SEED_DEFS[i], i);
}

export function getAllDetails(): ProductDetail[] {
  return SEED_DEFS.map(toDetail);
}

/** Dev-time sanity checks: no duplicate slugs, valid categories, valid collection ids. Returns problems. */
export function validateCatalog(): string[] {
  const problems: string[] = [];
  const known = new Set<string>(DEFAULT_CATEGORIES.map((c) => c.id));
  const slugs = new Set<string>();
  for (const p of PRODUCTS) {
    if (slugs.has(p.slug)) problems.push(`duplicate slug ${p.slug}`);
    slugs.add(p.slug);
    for (const c of p.categories) if (!known.has(c)) problems.push(`${p.id}: unknown category ${c}`);
  }
  for (const col of DEFAULT_COLLECTIONS) for (const id of col.productIds) if (!PRODUCT_BY_ID[id]) problems.push(`collection ${col.id}: unknown product ${id}`);
  for (const cat of known) {
    const n = PRODUCTS.filter((p) => p.categories.includes(cat)).length;
    if (n < 6) problems.push(`category ${cat} has only ${n} products`);
  }
  return problems;
}
