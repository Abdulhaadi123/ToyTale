"use client";

import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";
import { useHydrated } from "@/hooks/useHydrated";
import { useUIStore } from "@/store/useUIStore";
import { useWishlistStore } from "@/store/useShopperStore";

/** A heart that saves a product to the wishlist (kept in this browser). */
export function WishlistButton({
  productId,
  name,
  className,
  variant = "floating",
}: {
  productId: string;
  name: string;
  className?: string;
  variant?: "floating" | "inline";
}) {
  const hydrated = useHydrated();
  const saved = useWishlistStore((s) => s.ids.includes(productId));
  const on = hydrated && saved;
  const onClick = () => {
    const now = useWishlistStore.getState().toggle(productId);
    useUIStore.getState().pushToast(now ? `Saved ${name} to your wishlist.` : `Removed ${name} from your wishlist.`, {
      tone: "info",
      action: now ? { label: "View wishlist", href: "/wishlist" } : undefined,
    });
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from your wishlist` : `Save ${name} to your wishlist`}
      className={cn(
        "grid place-items-center rounded-full transition-all duration-300 ease-spring hover:scale-110 active:scale-90",
        variant === "floating" ? "h-10 w-10 bg-bone/95 text-ink shadow-paper backdrop-blur-sm" : "h-14 w-14 bg-ink/8 text-ink hover:bg-ink/12",
        on && "text-clay",
        className
      )}
    >
      <Heart className={cn(variant === "floating" ? "h-[1.15rem] w-[1.15rem]" : "h-6 w-6", on && "fill-current")} strokeWidth={2.2} />
    </button>
  );
}
