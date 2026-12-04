"use client";

import { useEffect } from "react";
import { useLiveProducts } from "@/lib/commerce/live";
import { useHydrated } from "@/hooks/useHydrated";
import { useRecentStore } from "@/store/useShopperStore";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ProductRail } from "./ProductRail";

/** Remembers that this product was looked at (in this browser only). */
export function TrackView({ productId }: { productId: string }) {
  useEffect(() => {
    useRecentStore.getState().push(productId);
  }, [productId]);
  return null;
}

/** The last few products you looked at. Hidden until there is something to show. */
export function RecentlyViewed({ excludeId, className }: { excludeId?: string; className?: string }) {
  const hydrated = useHydrated();
  const ids = useRecentStore((s) => s.ids);
  const products = useLiveProducts(ids.filter((id) => id !== excludeId)).slice(0, 8);
  if (!hydrated || products.length === 0) return null;
  return (
    <section className={className} aria-label="Recently viewed">
      <div className="page-container">
        <SectionTitle eyebrow="Pick up where you left off" title="Recently viewed" />
        <ProductRail products={products} label="Recently viewed products" className="mt-12" />
      </div>
    </section>
  );
}
