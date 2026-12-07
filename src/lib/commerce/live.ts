"use client";

import { useMemo } from "react";
import { PRODUCTS, type ProductSummary } from "@/data/catalog";
import { useHydrated } from "@/hooks/useHydrated";
import { useAdminStore, type CreatedProduct, type ProductEdit } from "@/store/useAdminStore";
import { useCartStore } from "@/store/useCartStore";
import { computeTotals, priceLine, type PricedLine, type StockMap, type Totals } from "./pricing";

interface AdminSnapshot {
  edits: Record<string, ProductEdit>;
  created: CreatedProduct[];
  stock: StockMap;
}

/** The catalog as the shopper sees it: static data plus anything the admin changed in this browser. */
export function mergeCatalog(base: ProductSummary[], s: AdminSnapshot): ProductSummary[] {
  const merged = base.map((p) => {
    const e = s.edits[p.id];
    const stock = s.stock[p.id];
    if (!e && stock === undefined) return p;
    return {
      ...p,
      ...(e?.name !== undefined && { name: e.name }),
      ...(e?.tagline !== undefined && { tagline: e.tagline }),
      ...(e?.price !== undefined && { price: e.price }),
      ...(e?.salePrice !== undefined && { salePrice: e.salePrice ?? undefined }),
      ...(e?.categories?.length && { categories: e.categories }),
      stock: stock ?? p.stock,
    };
  });
  const created = s.created.map((p) => ({ ...p, stock: s.stock[p.id] ?? p.stock }));
  return [...created, ...merged].filter((p) => !s.edits[p.id]?.hidden);
}

export function useLiveCatalog(): ProductSummary[] {
  const hydrated = useHydrated();
  const edits = useAdminStore((s) => s.edits);
  const created = useAdminStore((s) => s.created);
  const stock = useAdminStore((s) => s.stock);
  return useMemo(() => (hydrated ? mergeCatalog(PRODUCTS, { edits, created, stock }) : PRODUCTS), [hydrated, edits, created, stock]);
}

export function useLiveProduct(id: string): ProductSummary | undefined {
  const catalog = useLiveCatalog();
  return useMemo(() => catalog.find((p) => p.id === id), [catalog, id]);
}

export function useLiveProducts(ids: string[]): ProductSummary[] {
  const catalog = useLiveCatalog();
  return useMemo(() => {
    const map = new Map(catalog.map((p) => [p.id, p]));
    return ids.map((id) => map.get(id)).filter((p): p is ProductSummary => !!p);
  }, [catalog, ids]);
}

export interface CartPricing extends Totals {
  /** false until the browser has loaded the saved cart (so server and client markup match) */
  ready: boolean;
}

/** Cart lines priced against the live catalog, with the coupon and delivery choice applied. */
export function useCartPricing(opts: { city?: string } = {}): CartPricing {
  const hydrated = useHydrated();
  const lines = useCartStore((s) => s.lines);
  const couponCode = useCartStore((s) => s.couponCode);
  const delivery = useCartStore((s) => s.delivery);
  const coupons = useAdminStore((s) => s.coupons);
  const stock = useAdminStore((s) => s.stock);
  const catalog = useLiveCatalog();

  return useMemo(() => {
    const map = new Map(catalog.map((p) => [p.id, p]));
    const priced: PricedLine[] = [];
    if (hydrated) {
      for (const l of lines) {
        const product = map.get(l.productId);
        if (product) priced.push(priceLine(product, l.variantId, l.quantity, stock));
      }
    }
    const totals = computeTotals(priced, { couponCode, coupons, delivery, city: opts.city });
    return { ...totals, ready: hydrated };
  }, [hydrated, lines, couponCode, delivery, coupons, stock, catalog, opts.city]);
}

/** How many items are in the cart (0 until hydrated). */
export function useCartCount(): number {
  const hydrated = useHydrated();
  const lines = useCartStore((s) => s.lines);
  return hydrated ? lines.reduce((n, l) => n + l.quantity, 0) : 0;
}
