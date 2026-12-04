import type { ProductSummary } from "@/data/catalog";
import { discountPercent } from "@/data/catalog";
import { cn } from "@/lib/cn";

/** The little labels on a product picture: sale, new, bestseller or sold out. */
export function ProductBadges({ product, className }: { product: ProductSummary; className?: string }) {
  const pct = discountPercent(product);
  const base = "rounded-full px-3 py-1.5 font-display text-[0.72rem] font-extrabold tracking-wide shadow-paper";
  return (
    <div className={cn("pointer-events-none flex flex-col items-start gap-1.5", className)}>
      {product.stock <= 0 ? (
        <span className={cn(base, "bg-ink text-bone")}>Sold out</span>
      ) : (
        <>
          {pct > 0 && <span className={cn(base, "bg-clay text-bone")}>−{pct}%</span>}
          {product.isNew && <span className={cn(base, "bg-mustard text-ink")}>New</span>}
          {!product.isNew && product.isBestseller && <span className={cn(base, "bg-bone text-ink")}>Bestseller</span>}
        </>
      )}
    </div>
  );
}
