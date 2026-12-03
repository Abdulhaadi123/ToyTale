"use client";

import { formatAmount } from "@/lib/currency";
import type { ToyProduct } from "@/data/toys";
import { useCurrency } from "@/store/useToyBoxStore";
import { AddButton } from "@/components/cart/AddButton";

/** Price (with the other currency, quietly) and the primary add-to-box action. */
export function PriceAndAdd({ toy, hint = true }: { toy: ToyProduct; hint?: boolean }) {
  const currency = useCurrency();
  const other = currency === "PKR" ? "USD" : "PKR";
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div>
        <p className="font-display text-[2.4rem] font-extrabold leading-none tracking-tight">
          {formatAmount(toy.priceUSD, toy.pricePKR, currency)}
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          {formatAmount(toy.priceUSD, toy.pricePKR, other)}
          {hint && " · switch currency in the header"}
        </p>
      </div>
      <AddButton toy={toy} variant="pill" className="h-14 px-8 text-base" />
    </div>
  );
}
