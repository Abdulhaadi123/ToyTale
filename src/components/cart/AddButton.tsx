"use client";

import { Plus, ShoppingBag } from "lucide-react";
import type { ProductSummary } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { useQuickLook } from "@/components/product/QuickLook";
import { useDragActions } from "./ToyBoxProvider";

/**
 * Accessible, tappable alternative to dragging. Flies the product into the cart.
 * Products with options (colour, pack size…) open Quick Look so a choice can be made first.
 */
export function AddButton({
  product,
  variant = "round",
  tone = "dark",
  label = "Add to cart",
  variantId,
  quantity = 1,
  from,
  className,
  disabled,
}: {
  product: ProductSummary;
  variant?: "round" | "pill" | "block";
  /** "light" for use on dark backgrounds */
  tone?: "dark" | "light" | "accent";
  /** visible text of the pill / block */
  label?: string;
  variantId?: string;
  quantity?: number;
  /** the element the picture should fly out of (defaults to the nearest draggable picture, else this button) */
  from?: () => HTMLElement | null;
  className?: string;
  disabled?: boolean;
}) {
  const { quickAdd } = useDragActions();
  const { open } = useQuickLook();
  const soldOut = product.stock <= 0;
  const needsOption = !!product.variants && !variantId;
  const palette =
    tone === "light" ? "bg-bone text-ink" : tone === "accent" ? "bg-clay text-bone shadow-[0_5px_0_0_var(--color-clay-deep)]" : "bg-ink text-bone";

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (needsOption) {
      open(product.id);
      return;
    }
    const source = from?.() ?? e.currentTarget.closest<HTMLElement>("[data-toy-source]") ?? e.currentTarget;
    quickAdd(product, source, { variantId, quantity });
  };

  const text = soldOut ? "Sold out" : needsOption ? "Choose options" : label;
  const aria = soldOut ? `${product.name} is sold out` : needsOption ? `Choose options for ${product.name}` : `Add ${product.name} to your cart`;

  if (variant === "block") {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={soldOut || disabled}
        aria-label={aria}
        className={cn(
          "inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full px-8 font-display text-base font-bold transition-[transform,opacity] duration-300 ease-spring hover:scale-[1.02] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100",
          palette,
          className
        )}
      >
        <ShoppingBag className="h-5 w-5" />
        {text}
      </button>
    );
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={soldOut || disabled}
        aria-label={aria}
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-full px-5 font-display text-sm font-bold transition-transform duration-300 ease-spring hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100",
          palette,
          className
        )}
      >
        <Plus className="h-4 w-4" strokeWidth={3} />
        {soldOut ? "Sold out" : needsOption ? "Options" : label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={soldOut || disabled}
      aria-label={aria}
      className={cn(
        "grid h-11 w-11 place-items-center rounded-full transition-transform duration-300 ease-spring hover:scale-110 hover:rotate-90 active:scale-90 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:rotate-0 disabled:hover:scale-100",
        palette,
        className
      )}
    >
      <Plus className="h-5 w-5" strokeWidth={3} />
    </button>
  );
}
