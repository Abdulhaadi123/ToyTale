"use client";

import { useState } from "react";
import { Tag, Trash2, X } from "lucide-react";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useSettings } from "@/components/backend/CatalogProvider";
import type { Coupon } from "@/data/coupons";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { PricedLine, Totals } from "@/lib/commerce/pricing";
import { formatPKR } from "@/lib/format";
import { useCartStore } from "@/store/useCartStore";
import { QuantityStepper } from "@/components/product/BuyBox";
import { ProductThumb } from "@/components/product/ProductThumb";
import { TLink } from "@/components/shell/Transition";

/** How close the order is to free delivery. */
export function FreeShippingBar({ remaining, className }: { remaining: number; className?: string }) {
  const goal = useSettings().freeShippingThreshold;
  if (goal <= 0) return null;
  const pct = Math.max(0, Math.min(100, ((goal - remaining) / goal) * 100));
  return (
    <div className={cn("rounded-[1.4rem] bg-sage/30 p-4", className)}>
      <p className="font-display text-[0.92rem] font-bold">
        {remaining <= 0 ? "You have unlocked free delivery." : `Add ${formatPKR(remaining)} more for free delivery.`}
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(goal, goal - remaining)} aria-label="Progress to free delivery">
        <div className="h-full rounded-full bg-sage-deep transition-[width] duration-700 ease-out-expo" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** One line in the cart: picture, name, option, quantity, price, remove. */
export function CartLineRow({
  line,
  onNavigate,
  size = "md",
}: {
  line: PricedLine;
  onNavigate?: () => void;
  size?: "sm" | "md";
}) {
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeLine = useCartStore((s) => s.removeLine);
  const option = line.product.variants?.options.find((o) => o.id === line.variantId);
  const over = line.quantity > line.available;
  const max = Math.max(1, Math.min(10, line.available));
  return (
    <div className={cn("grid gap-4 rounded-[1.5rem] bg-bone p-4 shadow-paper", size === "md" ? "grid-cols-[6rem_minmax(0,1fr)] sm:grid-cols-[7rem_minmax(0,1fr)]" : "grid-cols-[5rem_minmax(0,1fr)]")}>
      <TLink href={`/product/${line.product.slug}`} onClick={onNavigate} aria-label={line.product.name} className="block overflow-hidden rounded-[1.1rem]">
        <ProductThumb product={line.product} palette={option?.palette} sizes="112px" />
      </TLink>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <TLink href={`/product/${line.product.slug}`} onClick={onNavigate} className="font-display text-[0.98rem] font-bold leading-snug hover:underline">
              {line.product.name}
            </TLink>
            {line.variantLabel && <p className="mt-0.5 text-sm text-ink-soft">{line.variantLabel}</p>}
          </div>
          <button
            type="button"
            onClick={() => removeLine(line.key)}
            aria-label={`Remove ${line.product.name}`}
            className="-mr-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink/40 transition-colors hover:bg-clay/15 hover:text-clay-deep"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        {over && <p className="mt-1 text-xs font-bold text-clay-deep">Only {line.available} available. Please lower the quantity.</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
          <QuantityStepper value={line.quantity} onChange={(n) => setQuantity(line.key, n)} max={max} size="sm" label={`Quantity of ${line.product.name}`} />
          <div className="text-right">
            <p className="font-display font-extrabold">{formatPKR(line.total)}</p>
            {line.compareAt && <p className="text-xs text-ink-soft line-through">{formatPKR(line.compareAt * line.quantity)}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Apply a coupon code. The result is shown straight away. */
export function CouponForm({ totals, className }: { totals: Pick<Totals, "coupon" | "couponError" | "couponDiscount">; className?: string }) {
  const code = useCartStore((s) => s.couponCode);
  const live = useBackendLive();
  const apply = useCartStore((s) => s.applyCoupon);
  const setCoupon = useCartStore((s) => s.setCoupon);
  const remove = useCartStore((s) => s.removeCoupon);
  const [value, setValue] = useState("");
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState("");
  const submitCode = async () => {
    const typed = value.trim();
    if (!typed) return;
    if (!live) {
      apply(typed);
      setValue("");
      return;
    }
    // with Firebase on the server decides whether a code works; the order is checked again when it is placed
    setChecking(true);
    setProblem("");
    const res = await api<{ coupon: Coupon }>("GET", `/api/coupons/${encodeURIComponent(typed.toUpperCase())}`);
    setChecking(false);
    if (res.ok) {
      setCoupon(res.data.coupon);
      setValue("");
    } else setProblem(res.error);
  };
  return (
    <div className={className}>
      {totals.coupon ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-sage/35 px-4 py-3">
          <p className="flex items-center gap-2 font-display text-sm font-bold">
            <Tag className="h-4 w-4 text-sage-deep" />
            {totals.coupon.code}
            <span className="font-medium text-ink-soft">{totals.coupon.label}</span>
          </p>
          <button type="button" onClick={remove} aria-label="Remove coupon" className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/10">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        // not a <form>: at checkout this sits inside the checkout form, and nested forms are invalid (Enter would place the order)
        <div className="flex gap-2" role="group" aria-label="Coupon code">
          <label htmlFor="coupon-code" className="sr-only">
            Coupon code
          </label>
          <input
            id="coupon-code"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setProblem("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void submitCode();
              }
            }}
            placeholder="Coupon code"
            autoComplete="off"
            className="h-12 min-w-0 flex-1 rounded-full bg-paper px-5 text-sm uppercase outline-none ring-1 ring-ink/15 placeholder:normal-case focus:ring-2 focus:ring-clay"
          />
          <button type="button" onClick={() => void submitCode()} disabled={checking} className="h-12 rounded-full bg-ink px-6 font-display text-sm font-bold text-bone transition-transform hover:scale-105 active:scale-95 disabled:opacity-60">
            {checking ? "Checking…" : "Apply"}
          </button>
        </div>
      )}
      {problem && <p className="mt-2 text-sm font-semibold text-clay-deep" role="alert">{problem}</p>}
      {code && totals.couponError && <p className="mt-2 text-sm font-semibold text-clay-deep" role="alert">{totals.couponError}</p>}
      {!live && !totals.coupon && !totals.couponError && (
        <p className="mt-2 text-xs text-ink-soft">Sample codes to try: WELCOME10, FREESHIP, SAVE500, STEM15.</p>
      )}
    </div>
  );
}

/** Subtotal, savings, shipping and total. */
export function TotalsList({
  totals,
  shippingNote,
  className,
}: {
  totals: Totals;
  /** e.g. "Calculated at checkout" */
  shippingNote?: string;
  className?: string;
}) {
  return (
    <dl className={cn("space-y-2.5 text-[0.95rem]", className)}>
      <div className="flex justify-between text-ink-soft">
        <dt>Subtotal ({totals.itemCount} {totals.itemCount === 1 ? "item" : "items"})</dt>
        <dd className="text-ink">{formatPKR(totals.subtotal)}</dd>
      </div>
      {totals.saleSavings > 0 && (
        <div className="flex justify-between text-sage-deep">
          <dt>Sale prices already save you</dt>
          <dd className="font-semibold">{formatPKR(totals.saleSavings)}</dd>
        </div>
      )}
      {totals.couponDiscount > 0 && (
        <div className="flex justify-between font-semibold text-sage-deep">
          <dt>Coupon {totals.coupon?.code}</dt>
          <dd>−{formatPKR(totals.couponDiscount)}</dd>
        </div>
      )}
      <div className="flex justify-between text-ink-soft">
        <dt>{totals.shippingLabel}</dt>
        <dd className="text-ink">{shippingNote ?? (totals.shipping === 0 ? "Free" : formatPKR(totals.shipping))}</dd>
      </div>
      <div className="flex items-baseline justify-between border-t border-ink/10 pt-4 font-display text-[1.45rem] font-extrabold">
        <dt>Total</dt>
        <dd>{formatPKR(totals.total)}</dd>
      </div>
    </dl>
  );
}
