"use client";

import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { wishlistKeptNote } from "@/lib/account/wishlist-merge";
import { useLiveProducts } from "@/lib/commerce/live";
import { useHydrated } from "@/hooks/useHydrated";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useUIStore } from "@/store/useUIStore";
import { useWishlistStore } from "@/store/useShopperStore";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { ProductCard } from "@/components/product/ProductCard";
import { TLink } from "@/components/shell/Transition";
import { EmptyState, ghostButton, linkButton } from "@/components/ui/EmptyState";

export function WishlistPage() {
  const hydrated = useHydrated();
  const ids = useWishlistStore((s) => s.ids);
  const clear = useWishlistStore((s) => s.clear);
  const products = useLiveProducts(ids);
  const live = useBackendLive();
  const sessionReady = useSessionStore((s) => s.status === "ready");
  const signedIn = useSessionStore((s) => s.user !== null);

  if (!hydrated) return <div className="h-72 animate-pulse rounded-[2rem] bg-ink/6" aria-busy="true" />;
  if (!products.length) {
    return (
      <EmptyState icon={<Heart />} title="Your wishlist is empty" text="Tap the heart on any toy to keep it here for later. Handy for birthdays and gift ideas.">
        <TLink href="/shop" className={linkButton}>
          Find something to love
        </TLink>
        <TLink href="/collections/birthday-gift-guide" className={ghostButton}>
          Birthday gift guide
        </TLink>
      </EmptyState>
    );
  }

  const addable = products.filter((p) => !p.variants && p.stock > 0);
  const addAll = () => {
    let n = 0;
    for (const p of addable) if (useCartStore.getState().addItem(p.id).ok) n++;
    useUIStore.getState().pushToast(n ? `Added ${n} ${n === 1 ? "toy" : "toys"} to your cart.` : "Nothing could be added.", {
      tone: n ? "success" : "info",
      action: n ? { label: "View cart", href: "/cart" } : undefined,
    });
  };

  return (
    <>
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <p className="text-ink-soft">
          {products.length} saved {products.length === 1 ? "toy" : "toys"}. {wishlistKeptNote(live, sessionReady, signedIn)}
        </p>
        <div className="flex flex-wrap gap-3">
          {addable.length > 0 && (
            <button type="button" onClick={addAll} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 font-display text-sm font-bold text-bone transition-transform hover:scale-105">
              <ShoppingBag className="h-4 w-4" /> Add all available to cart
            </button>
          )}
          <button type="button" onClick={clear} className="inline-flex h-11 items-center gap-2 rounded-full px-5 font-display text-sm font-bold ring-2 ring-ink/20 transition-colors hover:ring-ink">
            <Trash2 className="h-4 w-4" /> Clear wishlist
          </button>
        </div>
      </div>
      <ul className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((p, i) => (
          <li key={p.id}>
            <ProductCard product={p} list={products.map((x) => x.id)} eager={i < 4} />
          </li>
        ))}
      </ul>
    </>
  );
}
