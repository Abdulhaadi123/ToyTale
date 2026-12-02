import { toyById, type ToyProduct } from "@/data/toys";

export interface BoxLine {
  toy: ToyProduct;
  quantity: number;
}

export interface BoxSummary {
  lines: BoxLine[];
  count: number;
  subtotalUSD: number;
  subtotalPKR: number;
  discountUSD: number;
  discountPKR: number;
  totalUSD: number;
  totalPKR: number;
  /** toys still needed to unlock the pack-3 saving (0 when unlocked) */
  toysToDiscount: number;
  skills: string[];
}

/** Demo pricing carried over from the original prototype: pack 3+ toys, save 10%. */
export const BUNDLE_THRESHOLD = 3;
export const BUNDLE_RATE = 0.1;

export function summarizeBox(items: { id: string; quantity: number }[]): BoxSummary {
  const lines: BoxLine[] = [];
  for (const item of items) {
    const toy = toyById(item.id);
    if (toy && item.quantity > 0) lines.push({ toy, quantity: item.quantity });
  }
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const subtotalUSD = lines.reduce((n, l) => n + l.toy.priceUSD * l.quantity, 0);
  const subtotalPKR = lines.reduce((n, l) => n + l.toy.pricePKR * l.quantity, 0);
  const unlocked = count >= BUNDLE_THRESHOLD;
  const discountUSD = unlocked ? Math.round(subtotalUSD * BUNDLE_RATE) : 0;
  const discountPKR = unlocked ? Math.round(subtotalPKR * BUNDLE_RATE) : 0;
  return {
    lines,
    count,
    subtotalUSD,
    subtotalPKR,
    discountUSD,
    discountPKR,
    totalUSD: subtotalUSD - discountUSD,
    totalPKR: subtotalPKR - discountPKR,
    toysToDiscount: unlocked ? 0 : Math.max(0, BUNDLE_THRESHOLD - count),
    skills: Array.from(new Set(lines.flatMap((l) => l.toy.skills))),
  };
}
