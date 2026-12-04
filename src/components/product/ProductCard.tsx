"use client";

import { useRef } from "react";
import { Expand } from "lucide-react";
import { brandName, type ProductSummary } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { AddButton } from "@/components/cart/AddButton";
import { DraggableProduct } from "@/components/cart/DraggableProduct";
import { TLink } from "@/components/shell/Transition";
import { RatingStars } from "@/components/ui/RatingStars";
import { CompareButton } from "./CompareButton";
import { PriceBlock } from "./PriceBlock";
import { ProductBadges } from "./ProductBadges";
import { ProductMedia } from "./ProductMedia";
import { useQuickLook } from "./QuickLook";
import { WishlistButton } from "./WishlistButton";

interface ProductCardProps {
  product: ProductSummary;
  /** the products Quick Look should step through */
  list?: string[];
  eager?: boolean;
  className?: string;
  sizes?: string;
}

/**
 * The shop's product card: a calm square stage, then brand, name, rating, price and an
 * add button, with plenty of air between them. Pick the picture up and drop it on the cart
 * chest, tap + to fly it in, save it for later, compare it or open a Quick Look.
 */
export function ProductCard({
  product,
  list,
  eager = false,
  className,
  sizes = "(min-width: 1280px) 290px, (min-width: 1024px) 30vw, (min-width: 640px) 44vw, 90vw",
}: ProductCardProps) {
  const { open } = useQuickLook();
  const mediaRef = useRef<HTMLDivElement>(null);
  const soldOut = product.stock <= 0;
  const href = `/product/${product.slug}`;

  return (
    <article className={cn("group/card flex h-full flex-col", className)} aria-label={product.name}>
      <div ref={mediaRef} className="group/media relative">
        <DraggableProduct product={product} label="Drag" className="rounded-[1.75rem]">
          <TLink
            href={href}
            draggable={false}
            aria-label={`${product.name}: view product`}
            className="block overflow-hidden rounded-[1.75rem] shadow-paper ring-1 ring-ink/5 transition-shadow duration-500 group-hover/card:shadow-lift"
          >
            <ProductMedia product={product} sizes={sizes} eager={eager} hoverZoom className={soldOut ? "opacity-70 saturate-50" : undefined} />
          </TLink>
        </DraggableProduct>

        <ProductBadges product={product} className="absolute left-3.5 top-3.5" />

        <div className="absolute right-3.5 top-3.5 flex flex-col items-center gap-2">
          <WishlistButton productId={product.id} name={product.name} />
          <CompareButton
            productId={product.id}
            name={product.name}
            className="[@media(hover:hover)]:translate-y-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:transition-all [@media(hover:hover)]:group-hover/card:translate-y-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:focus-visible:translate-y-0 [@media(hover:hover)]:focus-visible:opacity-100 max-sm:hidden"
          />
        </div>

        <span className="pointer-events-none absolute bottom-3.5 left-3.5 rounded-full bg-bone/92 px-3 py-1.5 font-display text-xs font-bold text-ink shadow-paper backdrop-blur-sm">
          Ages {product.ageLabel}
        </span>

        <button
          type="button"
          onClick={() => open(product.id, list)}
          aria-label={`Quick look: ${product.name}`}
          className={cn(
            "absolute bottom-3.5 right-3.5 inline-flex h-10 items-center gap-2 rounded-full bg-bone/95 px-3.5 font-display text-sm font-bold text-ink shadow-paper backdrop-blur-sm transition-all duration-300 hover:bg-ink hover:text-bone",
            "[@media(hover:hover)]:translate-y-2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:translate-y-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:focus-visible:translate-y-0 [@media(hover:hover)]:focus-visible:opacity-100"
          )}
        >
          <Expand className="h-4 w-4" />
          <span className="[@media(hover:none)]:sr-only">Quick look</span>
        </button>
      </div>

      <div className="mt-5 flex flex-1 flex-col">
        <p className="eyebrow text-ink-soft">{brandName(product.brand)}</p>
        <h3 className="display-sm mt-2 line-clamp-3 min-h-[2.5em]" style={{ ["--fs" as string]: "clamp(0.95rem, 0.6rem + 1.3vw, 1.15rem)" }}>
          <TLink href={href} className="underline-offset-4 hover:underline">
            {product.name}
          </TLink>
        </h3>
        <RatingStars value={product.rating} count={product.reviewCount} className="mt-2" />

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div className="min-w-0">
            <PriceBlock product={product} size="md" />
            {!soldOut && product.stock <= 5 && <p className="mt-1 text-xs font-bold text-clay-deep">Only {product.stock} left</p>}
          </div>
          <AddButton product={product} variant={product.variants ? "pill" : "round"} label="Options" from={() => mediaRef.current} />
        </div>
      </div>
    </article>
  );
}
