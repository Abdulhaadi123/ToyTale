import type { CurrencyCode, ToyProduct } from "@/data/toys";

export function formatAmount(
  usd: number,
  pkr: number,
  currency: CurrencyCode
): string {
  if (currency === "PKR") return `Rs ${Math.round(pkr).toLocaleString("en-PK")}`;
  return `$${Math.round(usd).toLocaleString("en-US")}`;
}

export function formatToyPrice(toy: ToyProduct, currency: CurrencyCode): string {
  return formatAmount(toy.priceUSD, toy.pricePKR, currency);
}
