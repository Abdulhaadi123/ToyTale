import type { ProductSummary } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { ProductMedia } from "./ProductMedia";
import type { Palette } from "./art";

/** A small square picture of a product, for the cart, orders and drag ghosts. */
export function ProductThumb({
  product,
  sizes = "96px",
  className,
  palette,
}: {
  product: Pick<ProductSummary, "name" | "ageLabel" | "media" | "tint" | "shape">;
  sizes?: string;
  className?: string;
  palette?: Palette;
}) {
  return (
    <ProductMedia
      product={product}
      sizes={sizes}
      plain
      palette={palette}
      alt=""
      className={cn("h-full w-full", className)}
    />
  );
}
