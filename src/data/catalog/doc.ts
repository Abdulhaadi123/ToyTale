import { detailFor, summariseDef } from "./summarise";
import type { ProductDef, ProductDetail, ProductSummary } from "./types";

/**
 * A product as it is stored in Firestore (`products/{id}`): the definition the shop is built from, plus the few
 * things only a live shop needs. Every number is stored explicitly, so nothing is ever invented for a real product.
 */
export interface ProductDoc extends Omit<ProductDef, "days" | "slug"> {
  /** the address of the product page */
  slug: string;
  /** false = hidden from the shop but kept in the admin */
  published: boolean;
  /** the day it went on sale, YYYY-MM-DD (drives the "New" badge) */
  createdAt: string;
  sku: string;
  updatedAt: string;
  /** true once the star rating and review count come from real customer reviews (until then they may be the starter sample numbers) */
  ratingReal?: boolean;
}

export function docToSummary(doc: ProductDoc, now = Date.now()): ProductSummary {
  return summariseDef({ ...doc, stock: doc.stock ?? 0, rating: doc.rating ?? 0, reviews: doc.reviews ?? 0, pop: doc.pop ?? 0 }, { createdAt: doc.createdAt, now });
}

export function docToDetail(doc: ProductDoc, now = Date.now()): ProductDetail {
  return detailFor(doc, docToSummary(doc, now), doc.sku);
}

/**
 * A starter-catalogue definition as a Firestore document. With `samples` the made-up demo ratings and review counts are
 * kept (clearly sample content); without, new products start with no ratings at all.
 */
export function defToDoc(def: ProductDef, summary: ProductSummary, index: number, opts: { samples: boolean; now: string }): ProductDoc {
  const { days: _days, ...rest } = def;
  void _days;
  return {
    ...rest,
    slug: summary.slug,
    stock: summary.stock,
    rating: opts.samples ? summary.rating : 0,
    reviews: opts.samples ? summary.reviewCount : 0,
    pop: summary.popularity,
    published: true,
    createdAt: summary.createdAt,
    sku: `TT-${1001 + index}`,
    updatedAt: opts.now,
  };
}
