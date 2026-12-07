"use client";

import { useRef } from "react";
import { Eye } from "lucide-react";
import type { ProductSummary } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { AddButton } from "@/components/cart/AddButton";
import { PriceBlock } from "@/components/product/PriceBlock";
import { ProductMedia } from "@/components/product/ProductMedia";
import { ProductThumb } from "@/components/product/ProductThumb";
import { useQuickLook } from "@/components/product/QuickLook";
import { TLink } from "@/components/shell/Transition";
import { RatingStars } from "@/components/ui/RatingStars";
import { useCartStore } from "@/store/useCartStore";

/**
 * A toy Tally found, shown under her message. The one she recommends most is large (a picture on the toy's own
 * colour, her sticker, the price and a clear "Add to cart"); the others are single rows. Each card lands with a small
 * pop, one after another (`--i` is its place in the list, see `.tally-card` in globals.css).
 */
export function ProductPickCard({
  product,
  featured,
  index,
  instant = false,
  list,
  onNavigate,
}: {
  product: ProductSummary;
  featured: boolean;
  index: number;
  /** an older message: shown at once, without the pop */
  instant?: boolean;
  /** every toy in the same message, so Quick Look can step through them */
  list: string[];
  /** the shopper is leaving for the product page */
  onNavigate: () => void;
}) {
  const imageRef = useRef<HTMLDivElement>(null);
  const { open } = useQuickLook();
  const inCart = useCartStore((s) => s.lines.reduce((n, l) => (l.productId === product.id ? n + l.quantity : n), 0));
  const href = `/product/${product.slug}`;
  const onSale = !!product.salePrice;
  const style = { ["--i" as string]: index };

  if (featured) {
    return (
      <article className={cn("overflow-hidden rounded-[1.6rem] bg-bone shadow-paper ring-1 ring-ink/8", !instant && "tally-card")} style={style}>
        <div ref={imageRef} className="relative" style={{ backgroundColor: product.tint }}>
          {/* the picture is a big target for the mouse; keyboard and screen readers use the "Look closer" button below */}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => open(product.id, list)}
            className="group/media block w-full cursor-pointer px-4 py-3.5"
          >
            <span className="mx-auto block w-[min(10rem,54%)] overflow-hidden rounded-[1.4rem] shadow-[0_14px_22px_-14px_rgb(17_26_48_/_0.55)]">
              <ProductMedia product={product} sizes="190px" hoverZoom />
            </span>
          </button>
          <span className="pointer-events-none absolute left-3 top-3 -rotate-3 rounded-full bg-mustard px-3 py-1 font-display text-[0.8rem] font-extrabold text-ink shadow-paper">
            Tally&rsquo;s pick
          </span>
          {onSale && (
            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-clay px-2.5 py-1 font-display text-xs font-extrabold text-bone">Sale</span>
          )}
          <button
            type="button"
            onClick={() => open(product.id, list)}
            className="absolute bottom-3 left-3 inline-flex h-8 items-center gap-1.5 rounded-full bg-white/85 px-3 font-display text-xs font-bold text-ink shadow-paper backdrop-blur transition-colors hover:bg-white"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Look closer
          </button>
          {inCart > 0 && (
            <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-sage-deep px-2.5 py-1 font-display text-xs font-bold text-bone">In your cart · {inCart}</span>
          )}
        </div>
        <div className="px-4 pb-4 pt-3">
          <h3 className="font-display text-[1.2rem] font-extrabold leading-tight tracking-tight">
            <TLink href={href} onClick={onNavigate} className="underline-offset-4 hover:underline">
              {product.name}
            </TLink>
          </h3>
          <p className="mt-1 line-clamp-1 text-sm leading-snug text-ink-soft">{product.tagline}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <RatingStars value={product.rating} count={product.reviewCount} size={13} className="text-[0.8rem]" />
            <span className="text-[0.8rem] text-ink-soft">Ages {product.ageLabel}</span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <PriceBlock product={product} size="md" />
            <AddButton product={product} variant="pill" tone="accent" className="shrink-0 whitespace-nowrap" from={() => imageRef.current} />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={cn("flex items-center gap-3 rounded-[1.4rem] bg-bone p-2.5 pr-3 shadow-paper ring-1 ring-ink/8", !instant && "tally-card")} style={style}>
      <div ref={imageRef} className="relative h-[4.9rem] w-[4.9rem] shrink-0 overflow-hidden rounded-[1.1rem]">
        <button type="button" onClick={() => open(product.id, list)} aria-label={`Look closer at ${product.name}`} className="block h-full w-full cursor-pointer">
          <ProductThumb product={product} sizes="80px" />
        </button>
        {inCart > 0 && (
          <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-sage-deep/90 py-0.5 text-center font-display text-[0.65rem] font-bold text-bone">In cart · {inCart}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 font-display text-[0.98rem] font-extrabold leading-snug tracking-tight">
          <TLink href={href} onClick={onNavigate} className="underline-offset-4 hover:underline">
            {product.name}
          </TLink>
        </h3>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5">
          <RatingStars value={product.rating} count={product.reviewCount} size={11} showValue={false} className="text-[0.72rem]" />
          <span className="text-[0.74rem] text-ink-soft">Ages {product.ageLabel}</span>
        </div>
        <PriceBlock product={product} size="sm" className="mt-1" />
      </div>
      <AddButton product={product} variant="round" from={() => imageRef.current} />
    </article>
  );
}
