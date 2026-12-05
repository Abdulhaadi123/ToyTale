import type { CategoryId } from "./catalog/categories";

export interface Coupon {
  code: string;
  label: string;
  type: "percent" | "fixed" | "free-shipping";
  /** percent (0–100) or PKR amount */
  value: number;
  minSubtotal: number;
  maxDiscount?: number;
  /** only these categories count towards the discount (all when empty) */
  categories?: CategoryId[];
  active: boolean;
}

/** Sample coupons. Real coupons would be created and validated on the server. */
export const COUPONS: Coupon[] = [
  { code: "WELCOME10", label: "10% off your order (up to Rs 2,000)", type: "percent", value: 10, minSubtotal: 3000, maxDiscount: 2000, active: true },
  { code: "FREESHIP", label: "Free standard delivery", type: "free-shipping", value: 0, minSubtotal: 2500, active: true },
  { code: "SAVE500", label: "Rs 500 off orders over Rs 6,000", type: "fixed", value: 500, minSubtotal: 6000, active: true },
  { code: "STEM15", label: "15% off STEM toys and science kits", type: "percent", value: 15, minSubtotal: 0, categories: ["stem-toys", "science-kits"], active: true },
  { code: "EXPIRED20", label: "20% off (ended)", type: "percent", value: 20, minSubtotal: 0, active: false },
];

const rs = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

/** The big figure on an offer card: "10%", "Rs 500" or "Free". */
export function couponBadge(c: Coupon): { big: string; small: string } {
  if (c.type === "percent") return { big: `${c.value}%`, small: "off" };
  if (c.type === "fixed") return { big: rs(c.value), small: "off" };
  return { big: "Free", small: "delivery" };
}

/** The conditions in a short sentence: "Orders over Rs 3,000, up to Rs 2,000 off." */
export function couponDetail(c: Coupon): string {
  const parts: string[] = [];
  if (c.minSubtotal > 0) parts.push(`Orders over ${rs(c.minSubtotal)}`);
  if (c.type === "percent" && c.maxDiscount) parts.push(`up to ${rs(c.maxDiscount)} off`);
  return parts.length ? `${parts.join(", ")}.` : "No minimum order.";
}
