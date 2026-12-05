import { COUPONS, type Coupon } from "@/data/coupons";
import { DEFAULT_SETTINGS, standardDelivery, type StoreSettings } from "@/data/settings";
import type { DeliveryId } from "@/data/store";
import { unitPrice, type ProductSummary } from "@/data/catalog";

export const MAX_QTY = 10;

export interface LineInput {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface PricedLine {
  key: string;
  product: ProductSummary;
  variantId?: string;
  variantLabel?: string;
  /** what one unit costs now */
  unit: number;
  /** the price before any sale, for strike-through */
  compareAt?: number;
  quantity: number;
  total: number;
  /** units available (after admin and order adjustments) */
  available: number;
}

export const lineKey = (productId: string, variantId?: string) => (variantId ? `${productId}:${variantId}` : productId);

export type StockMap = Record<string, number>;

export function priceLine(
  product: ProductSummary,
  variantId: string | undefined,
  quantity: number,
  stock: StockMap = {}
): PricedLine {
  const option = product.variants?.options.find((o) => o.id === variantId);
  const delta = option?.priceDelta ?? 0;
  const unit = unitPrice(product, delta);
  const base = stock[product.id] ?? product.stock;
  const available = option?.stock !== undefined ? Math.min(option.stock, base) : base;
  return {
    key: lineKey(product.id, variantId),
    product,
    variantId,
    variantLabel: option ? `${product.variants?.label}: ${option.label}` : undefined,
    unit,
    compareAt: product.salePrice ? product.price + delta : undefined,
    quantity,
    total: unit * quantity,
    available,
  };
}

export type CouponResult =
  | { ok: true; coupon: Coupon; discount: number; freeShipping: boolean }
  | { ok: false; reason: string };

export function evaluateCoupon(code: string, lines: PricedLine[], coupons: Coupon[] = COUPONS): CouponResult {
  const coupon = coupons.find((c) => c.code.toLowerCase() === code.trim().toLowerCase());
  if (!coupon) return { ok: false, reason: "That code is not valid." };
  if (!coupon.active) return { ok: false, reason: "That code has ended." };
  const subtotal = lines.reduce((n, l) => n + l.total, 0);
  if (subtotal < coupon.minSubtotal) {
    return { ok: false, reason: `Add Rs ${(coupon.minSubtotal - subtotal).toLocaleString("en-PK")} more to use ${coupon.code}.` };
  }
  const eligible = coupon.categories?.length
    ? lines.filter((l) => l.product.categories.some((c) => coupon.categories?.includes(c)))
    : lines;
  const base = eligible.reduce((n, l) => n + l.total, 0);
  if (coupon.categories?.length && base === 0) {
    return { ok: false, reason: `${coupon.code} only applies to selected categories.` };
  }
  if (coupon.type === "free-shipping") return { ok: true, coupon, discount: 0, freeShipping: true };
  let discount = coupon.type === "percent" ? Math.round((base * coupon.value) / 100) : Math.min(coupon.value, base);
  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  return { ok: true, coupon, discount, freeShipping: false };
}

export interface Totals {
  lines: PricedLine[];
  itemCount: number;
  subtotal: number;
  /** money saved by sale prices (already reflected in subtotal) */
  saleSavings: number;
  couponDiscount: number;
  couponError?: string;
  coupon?: Coupon;
  shipping: number;
  shippingLabel: string;
  expressAvailable: boolean;
  total: number;
  /** the order total that unlocks free standard delivery (0 when the shop has no such offer) */
  freeShippingGoal: number;
  freeShippingRemaining: number;
}

export function computeTotals(
  lines: PricedLine[],
  opts: { couponCode?: string | null; coupons?: Coupon[]; delivery?: DeliveryId; city?: string; settings?: StoreSettings } = {}
): Totals {
  const subtotal = lines.reduce((n, l) => n + l.total, 0);
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);
  const saleSavings = lines.reduce((n, l) => n + (l.compareAt ? (l.compareAt - l.unit) * l.quantity : 0), 0);

  let couponDiscount = 0;
  let couponError: string | undefined;
  let coupon: Coupon | undefined;
  let freeShippingCoupon = false;
  if (opts.couponCode && lines.length) {
    const res = evaluateCoupon(opts.couponCode, lines, opts.coupons);
    if (res.ok) {
      coupon = res.coupon;
      couponDiscount = res.discount;
      freeShippingCoupon = res.freeShipping;
    } else couponError = res.reason;
  }

  const settings = opts.settings ?? DEFAULT_SETTINGS;
  const expressOption = settings.delivery.find((o) => o.id === "express");
  const city = opts.city?.trim().toLowerCase();
  const expressAvailable = !!expressOption && (!city || settings.expressCities.some((c) => c.trim().toLowerCase() === city));
  const deliveryId: DeliveryId = opts.delivery === "express" && expressAvailable ? "express" : "standard";
  const option = (deliveryId === "express" ? expressOption : undefined) ?? standardDelivery(settings);
  const afterDiscount = Math.max(0, subtotal - couponDiscount);

  let shipping = option.fee;
  let shippingLabel = option.label;
  if (!lines.length) {
    shipping = 0;
  } else if (deliveryId === "standard" && (freeShippingCoupon || (option.freeOver !== undefined && afterDiscount >= option.freeOver))) {
    shipping = 0;
    shippingLabel = "Free standard delivery";
  }

  const standard = standardDelivery(settings);
  const freeShippingGoal = standard.freeOver ?? 0;
  const freeShippingRemaining = Math.max(0, freeShippingGoal - afterDiscount);
  return {
    lines,
    itemCount,
    subtotal,
    saleSavings,
    couponDiscount,
    couponError,
    coupon,
    shipping,
    shippingLabel,
    expressAvailable,
    total: afterDiscount + shipping,
    freeShippingGoal,
    freeShippingRemaining,
  };
}
