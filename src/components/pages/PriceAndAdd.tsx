"use client";

import { formatAmount } from "@/lib/currency";
import type { ToyProduct } from "@/data/toys";
import { useCurrency } from "@/store/useToyBoxStore";
import { AddButton } from "@/components/cart/AddButton";

export function PriceAndAdd({ toy }: { toy: ToyProduct }) {
  const currency = useCurrency();
  const other = currency === "PKR" ? "USD" : "PKR";
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <div>
        <p className="font-display text-4xl font-extrabold leading-none">
          {formatAmount(toy.priceUSD, toy.pricePKR, currency)}
        </p>
        <p className="mt-1 text-sm text-ink-soft">
          or {formatAmount(toy.priceUSD, toy.pricePKR, other)} · switch currency in the header
        </p>
      </div>
      <AddButton toy={toy} variant="pill" className="h-14 px-7 text-base" />
    </div>
  );
}
