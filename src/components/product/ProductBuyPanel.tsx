"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ShoppingBag } from "lucide-react";
import { brandName, CATEGORY_BY_ID, SKILLS, type ProductSummary } from "@/data/catalog";
import { toyById } from "@/data/toys";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";
import { useCartCount, useLiveProduct } from "@/lib/commerce/live";
import { useCartStore } from "@/store/useCartStore";
import { useUIStore } from "@/store/useUIStore";
import { useHydrated } from "@/hooks/useHydrated";
import { AddButton } from "@/components/cart/AddButton";
import { RatingStars } from "@/components/ui/RatingStars";
import { BuyBox } from "./BuyBox";
import { ProductGallery } from "./ProductGallery";

/**
 * The top of a product page: the gallery on one side and the buying column on the other,
 * sharing the chosen option so the picture follows the colour. Uses the live catalog so a
 * price or stock change made in the admin shows up here straight away.
 */
export function ProductBuyPanel({ product: base, extra }: { product: ProductSummary; extra?: ReactNode }) {
  const live = useLiveProduct(base.id);
  const product = live ?? base;
  const [variantId, setVariantId] = useState<string | undefined>(base.variants?.options[0]?.id);
  const story = product.hasStory ? toyById(product.id) : undefined;
  const category = CATEGORY_BY_ID[product.categories[0]];
  const buyRef = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  const hydrated = useHydrated();
  const count = useCartCount();

  // Show a slim add-to-cart bar on phones once the real buttons have scrolled out of view.
  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.bottom < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // …and tuck the floating cart chest away while that bar is on screen (it has its own cart button).
  useEffect(() => {
    const small = window.matchMedia("(max-width: 1023px)").matches;
    useUIStore.getState().setDockHidden(past && small);
    return () => useUIStore.getState().setDockHidden(false);
  }, [past]);

  const option = product.variants?.options.find((o) => o.id === variantId);
  const delta = option?.priceDelta ?? 0;
  const price = (product.salePrice ?? product.price) + delta;
  const soldOut = (option?.stock !== undefined ? Math.min(option.stock, product.stock) : product.stock) <= 0;

  return (
    <>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 xl:gap-24">
        <div className="pdp-gallery min-w-0">
          <ProductGallery key={product.id} product={product} story={story} variantId={variantId} variant="page" />
        </div>

        <div className="min-w-0 lg:pt-2">
          <p className="eyebrow flex flex-wrap items-center gap-x-2.5 gap-y-1 text-ink-soft">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: product.accent }} />
            {brandName(product.brand)} · {category.name}
          </p>
          <h1 className="display-lg mt-4" style={{ ["--fs" as string]: "clamp(2rem, 3.3vw, 3rem)" }}>
            {product.name}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href="#reviews" className="rounded-lg underline-offset-4 hover:underline" aria-label={`${product.reviewCount} reviews. Jump to reviews.`}>
              <RatingStars value={product.rating} count={product.reviewCount} />
            </a>
            <span className="text-sm text-ink-soft">Ages {product.ageLabel}</span>
          </div>
          <p className="lead-sm mt-5 max-w-[46ch] text-ink-soft">{product.tagline}</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Skills it supports">
            {product.skills.slice(0, 4).map((id) => (
              <li key={id} className="rounded-full bg-ink/7 px-3.5 py-1.5 text-xs font-bold">
                {SKILLS.find((s) => s.id === id)?.label}
              </li>
            ))}
          </ul>

          <div ref={buyRef} className="mt-9 rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8">
            <BuyBox product={product} variantId={variantId} onVariantChange={setVariantId} />
          </div>

          {extra}
        </div>
      </div>

      {/* phones: a slim bar so you never have to scroll back up to buy */}
      <div
        inert={!past || undefined}
        aria-hidden={!past || undefined}
        className={cn(
          "fixed inset-x-0 bottom-0 z-[56] border-t border-ink/10 bg-bone/96 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_30px_-12px_rgba(27,39,66,0.25)] backdrop-blur-md transition-transform duration-500 ease-out-expo lg:hidden",
          past ? "translate-y-0" : "translate-y-full"
        )}
      >
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-bold leading-tight">{product.name}</p>
            <p className="mt-0.5 font-display text-base font-extrabold leading-none">{formatPKR(price)}</p>
          </div>
          <button
            type="button"
            onClick={() => useCartStore.getState().setDrawerOpen(true)}
            tabIndex={past ? 0 : -1}
            aria-label={`Open your cart. ${hydrated ? count : 0} items.`}
            className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink/8"
          >
            <ShoppingBag className="h-5 w-5" />
            {hydrated && count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-clay px-1 font-display text-[0.7rem] font-extrabold text-bone">{count}</span>
            )}
          </button>
          <div className="w-[10.5rem] shrink-0">
            <AddButton product={product} variant="block" variantId={variantId} tone="dark" label={soldOut ? "Sold out" : "Add to cart"} className="!h-12 !gap-2 !px-3 whitespace-nowrap !text-[0.92rem]" />
          </div>
        </div>
      </div>
    </>
  );
}
