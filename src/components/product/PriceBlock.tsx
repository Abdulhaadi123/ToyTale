import type { ProductSummary } from "@/data/catalog";
import { discountPercent } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";

/** The price, with the old price struck through when there is a sale. PKR only. */
export function PriceBlock({
  product,
  delta = 0,
  size = "md",
  className,
}: {
  product: Pick<ProductSummary, "price" | "salePrice">;
  /** extra cost of a chosen variant */
  delta?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const now = (product.salePrice ?? product.price) + delta;
  const was = product.salePrice ? product.price + delta : undefined;
  const pct = discountPercent(product);
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2.5 gap-y-1", className)}>
      <span className={cn("font-display font-extrabold tracking-tight", size === "lg" ? "text-[2.1rem]" : size === "md" ? "text-[1.3rem]" : "text-base", !!product.salePrice && "text-clay-deep")}>
        {formatPKR(now)}
      </span>
      {was && (
        <>
          <s className={cn("text-ink-soft", size === "lg" ? "text-lg" : "text-sm")}>
            <span className="sr-only">Was </span>
            {formatPKR(was)}
          </s>
          {size === "lg" && pct > 0 && (
            <span className="rounded-full bg-clay px-2.5 py-1 font-display text-xs font-extrabold text-bone">Save {pct}%</span>
          )}
        </>
      )}
    </p>
  );
}

export function StockNote({ stock, className }: { stock: number; className?: string }) {
  const tone = stock <= 0 ? "bg-ink/40" : stock <= 5 ? "bg-clay" : "bg-sage-deep";
  const text = stock <= 0 ? "Sold out" : stock <= 5 ? `Only ${stock} left` : "In stock";
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm font-semibold", stock > 5 ? "text-sage-deep" : stock > 0 ? "text-clay-deep" : "text-ink-soft", className)}>
      <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", tone)} />
      {text}
    </span>
  );
}
