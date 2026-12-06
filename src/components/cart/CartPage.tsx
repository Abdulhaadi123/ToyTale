"use client";

import { useMemo } from "react";
import { ArrowRight, Gift, Lock, ShoppingBag, Trash2 } from "lucide-react";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useCatalog, useSettings } from "@/components/backend/CatalogProvider";
import { bankTransferEnabled } from "@/data/settings";
import { relatedProducts } from "@/lib/commerce/related";
import { useCartPricing } from "@/lib/commerce/live";
import { cn } from "@/lib/cn";
import { useCartStore } from "@/store/useCartStore";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductRail } from "@/components/product/ProductRail";
import { TLink } from "@/components/shell/Transition";
import { CheckField, TextAreaField } from "@/components/ui/Form";
import { EmptyState, ghostButton, linkButton } from "@/components/ui/EmptyState";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { CartLineRow, CouponForm, FreeShippingBar, TotalsList } from "./CartParts";

function EmptyCart() {
  const catalog = useCatalog();
  const picks = useMemo(() => catalog.products.filter((p) => p.isBestseller && p.stock > 0).slice(0, 4), [catalog]);
  return (
    <div>
      <EmptyState
        icon={<ShoppingBag />}
        title="Your cart is empty"
        text="Add a toy or two and they will wait for you here, even if you close the tab."
      >
        <TLink href="/shop" className={linkButton}>
          Start shopping <ArrowRight className="h-4 w-4" />
        </TLink>
        <TLink href="/collections" className={ghostButton}>
          Browse collections
        </TLink>
      </EmptyState>
      <div className="mt-[var(--section-y-sm)]">
        <SectionTitle eyebrow="Popular right now" title="Parents are choosing these" />
        <ul className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {picks.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} list={picks.map((x) => x.id)} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** The full cart page: items, coupon, delivery progress and the order summary. */
export function CartPage() {
  const catalog = useCatalog();
  const settings = useSettings();
  const live = useBackendLive();
  const totals = useCartPricing();
  const clear = useCartStore((s) => s.clear);
  const giftWrap = useCartStore((s) => s.giftWrap);
  const setGiftWrap = useCartStore((s) => s.setGiftWrap);
  const giftNote = useCartStore((s) => s.giftNote);
  const setGiftNote = useCartStore((s) => s.setGiftNote);
  const blocked = totals.lines.some((l) => l.quantity > l.available || l.available <= 0);
  const suggestions = useMemo(() => (totals.lines[0] ? relatedProducts(totals.lines[0].product, catalog.products, 8).filter((p) => !totals.lines.some((l) => l.product.id === p.id)) : []), [totals.lines, catalog]);

  if (!totals.ready) {
    return (
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" aria-busy="true">
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-[1.5rem] bg-ink/6" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-[2rem] bg-ink/6" />
      </div>
    );
  }
  if (!totals.lines.length) return <EmptyCart />;

  return (
    <>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:gap-14">
        <div className="min-w-0 space-y-5">
          <ul className="space-y-4" aria-label="Items in your cart">
            {totals.lines.map((line) => (
              <li key={line.key}>
                <CartLineRow line={line} />
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <TLink href="/shop" className="font-display font-bold underline-offset-4 hover:underline">
              ← Continue shopping
            </TLink>
            <button type="button" onClick={clear} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-soft underline-offset-4 hover:text-clay-deep hover:underline">
              <Trash2 className="h-4 w-4" /> Empty the cart
            </button>
          </div>

          <div className="rounded-[1.75rem] bg-bone p-6 shadow-paper">
            <CheckField
              checked={giftWrap}
              onChange={(e) => setGiftWrap(e.target.checked)}
              label={
                <span className="flex items-center gap-2 font-display font-bold">
                  <Gift className="h-5 w-5 text-clay" /> This is a gift
                </span>
              }
              hint="Add a short note and we will include it in the parcel."
            />
            {giftWrap && (
              <TextAreaField
                label="Gift note"
                optional
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
                maxLength={160}
                placeholder="Happy birthday, Sara! Love, Aunty Noor"
                hint={`${giftNote.length}/160`}
                className="mt-5"
              />
            )}
          </div>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-[calc(var(--chrome-offset)+0.75rem)]" aria-label="Order summary">
          <div className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8">
            <h2 className="display-sm">Order summary</h2>
            <FreeShippingBar remaining={totals.freeShippingRemaining} className="mt-5" />
            <CouponForm totals={totals} className="mt-5" />
            <TotalsList totals={totals} className="mt-7" />
            <p className="mt-3 text-xs text-ink-soft">Delivery is shown for standard shipping. You can choose express and enter your city at checkout.</p>
            {blocked && <p className="mt-4 rounded-xl bg-clay/12 px-4 py-3 text-sm font-semibold text-clay-deep" role="alert">Please fix the items marked above before checking out.</p>}
            <TLink
              href={blocked ? "/cart" : "/checkout"}
              aria-disabled={blocked || undefined}
              className={cn("mt-6 inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-mustard font-display text-base font-bold text-ink shadow-[0_5px_0_0_#b07d1c] transition-transform duration-200 hover:translate-y-[2px] hover:shadow-[0_3px_0_0_#b07d1c] active:translate-y-[5px] active:shadow-none", blocked && "pointer-events-none opacity-50")}
            >
              <Lock className="h-4 w-4" /> Go to checkout
            </TLink>
            <ul className="mt-6 space-y-2 text-sm text-ink-soft">
              <li>{bankTransferEnabled(settings, live) ? "Pay by cash on delivery or bank transfer." : "Pay by cash on delivery."}</li>
              <li>{settings.returnWindowDays}-day returns on unused toys in their box.</li>
              {!live && <li>Nothing is charged in this demo store.</li>}
            </ul>
          </div>
        </aside>
      </div>

      {suggestions.length > 0 && (
        <div className="mt-[var(--section-y-sm)]">
          <SectionTitle eyebrow="Before you go" title="You might also like" />
          <ProductRail products={suggestions} label="Suggestions" className="mt-12" />
        </div>
      )}
    </>
  );
}
