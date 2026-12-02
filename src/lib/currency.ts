import type { CurrencyCode } from "@/data/toys";

export function formatToyPrice(
  priceUSD: number,
  pricePKR: number,
  currency: CurrencyCode
): string {
  if (currency === "PKR") {
    return `Rs ${pricePKR.toLocaleString("en-PK")}`;
  }
  return `$${priceUSD}`;
}
