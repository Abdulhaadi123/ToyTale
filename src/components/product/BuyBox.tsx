"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Minus, Plus, RotateCcw, ShieldCheck, Truck, Wallet } from "lucide-react";
import type { ProductSummary } from "@/data/catalog";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useSettings } from "@/components/backend/CatalogProvider";
import { bankTransferEnabled, standardDelivery } from "@/data/settings";
import { cn } from "@/lib/cn";
import { MAX_QTY } from "@/lib/commerce/pricing";
import { formatPKR } from "@/lib/format";
import { useCartStore } from "@/store/useCartStore";
import { useUIStore } from "@/store/useUIStore";
import { AddButton } from "@/components/cart/AddButton";
import { CompareButton } from "./CompareButton";
import { PriceBlock, StockNote } from "./PriceBlock";
import { WishlistButton } from "./WishlistButton";

export function QuantityStepper({
  value,
  onChange,
  max = MAX_QTY,
  size = "md",
  label = "Quantity",
}: {
  value: number;
  onChange: (n: number) => void;
  max?: number;
  size?: "sm" | "md";
  label?: string;
}) {
  const btn = cn("grid place-items-center rounded-full transition-colors hover:bg-ink hover:text-bone disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-inherit", size === "md" ? "h-10 w-10" : "h-8 w-8");
  return (
    <div className={cn("inline-flex items-center gap-1 rounded-full bg-ink/6 p-1", size === "md" ? "h-14" : "h-11")} role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label="One fewer">
        <Minus className="h-4 w-4" />
      </button>
      <span className={cn("text-center font-display font-extrabold tabular-nums", size === "md" ? "w-9 text-lg" : "w-7 text-base")} aria-live="polite">
        {value}
      </span>
      <button type="button" className={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="One more">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

export function VariantPicker({
  product,
  value,
  onChange,
}: {
  product: ProductSummary;
  value?: string;
  onChange: (id: string) => void;
}) {
  const group = product.variants;
  if (!group) return null;
  const chosen = group.options.find((o) => o.id === value);
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold text-ink-soft">
        {group.label}: <span className="text-ink">{chosen?.label}</span>
      </legend>
      <div className="flex flex-wrap gap-2.5">
        {group.options.map((o) => {
          const on = o.id === value;
          const out = o.stock !== undefined && o.stock <= 0;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => onChange(o.id)}
              disabled={out}
              aria-pressed={on}
              className={cn(
                "inline-flex h-11 items-center gap-2.5 rounded-full px-4 font-display text-sm font-bold ring-2 transition-all duration-200 disabled:opacity-40",
                on ? "bg-ink text-bone ring-ink" : "ring-ink/15 hover:ring-ink/50"
              )}
            >
              {o.swatch && <span aria-hidden="true" className="h-5 w-5 rounded-full ring-2 ring-bone/80" style={{ backgroundColor: o.swatch }} />}
              {o.label}
              {!!o.priceDelta && <span className={cn("text-xs", on ? "text-bone/70" : "text-ink-soft")}>+{formatPKR(o.priceDelta)}</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Everything needed to buy: price, stock, options, quantity, add to cart, buy now,
 * wishlist, compare and the delivery promise. Shared by the product page and Quick Look.
 */
export function BuyBox({
  product,
  variantId,
  onVariantChange,
  compact = false,
}: {
  product: ProductSummary;
  variantId?: string;
  onVariantChange: (id: string) => void;
  compact?: boolean;
}) {
  const router = useRouter();
  const settings = useSettings();
  const live = useBackendLive();
  const [qty, setQty] = useState(1);
  const option = product.variants?.options.find((o) => o.id === variantId);
  const available = option?.stock !== undefined ? Math.min(option.stock, product.stock) : product.stock;
  const max = Math.max(1, Math.min(MAX_QTY, available));
  const soldOut = available <= 0;
  const quantity = Math.min(qty, max);
  const delta = option?.priceDelta ?? 0;

  const buyNow = () => {
    const res = useCartStore.getState().addItem(product.id, { variantId, quantity });
    if (!res.ok) {
      useUIStore.getState().pushToast("Sorry, that product is sold out.", { tone: "error" });
      return;
    }
    router.push("/checkout");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <PriceBlock product={product} delta={delta} size="lg" />
        <StockNote stock={available} />
      </div>

      <VariantPicker product={product} value={variantId} onChange={onVariantChange} />

      <div className="flex flex-wrap items-center gap-3">
        <QuantityStepper value={quantity} onChange={setQty} max={max} />
        <div className="min-w-[12rem] flex-1">
          <AddButton product={product} variant="block" variantId={variantId} quantity={quantity} tone="dark" label="Add to cart" />
        </div>
        <WishlistButton productId={product.id} name={product.name} variant="inline" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={buyNow}
          disabled={soldOut}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-mustard px-6 font-display text-[0.95rem] font-bold text-ink shadow-[0_5px_0_0_#b07d1c] transition-transform duration-200 hover:translate-y-[2px] hover:shadow-[0_3px_0_0_#b07d1c] active:translate-y-[5px] active:shadow-none disabled:opacity-45 disabled:shadow-none"
        >
          Buy now
        </button>
        {!compact && <CompareButton productId={product.id} name={product.name} withLabel className="h-12" />}
      </div>

      <ul className="grid gap-3 rounded-[1.5rem] bg-ink/5 p-5 text-[0.92rem] sm:grid-cols-1">
        <li className="flex items-start gap-3">
          <Truck className="mt-0.5 h-5 w-5 shrink-0 text-sage-deep" />
          <span>
            <strong className="font-display font-bold">Delivery across Pakistan.</strong> {standardDelivery(settings).eta}{settings.freeShippingThreshold > 0 ? `, free over ${formatPKR(settings.freeShippingThreshold)}` : ""}.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-sage-deep" />
          <span>
            <strong className="font-display font-bold">Pay your way.</strong> Cash on delivery{bankTransferEnabled(settings, live) ? " or bank transfer" : ""}.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-sage-deep" />
          <span>
            <strong className="font-display font-bold">{settings.returnWindowDays}-day returns</strong> on unused toys in their box.
          </span>
        </li>
        {!compact && (
          <li className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sage-deep" />
            <span>Age guidance is on the box and on this page. Always supervise play with small parts.</span>
          </li>
        )}
      </ul>
      <p className="sr-only" aria-live="polite">
        <Check className="inline h-4 w-4" /> {soldOut ? "Sold out" : "In stock"}
      </p>
    </div>
  );
}
