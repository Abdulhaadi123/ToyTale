import { PAYMENT_METHODS, type DeliveryId, type PaymentMethodId } from "@/data/store";
import type { ProductSummary } from "@/data/catalog";
import { COUPONS } from "@/data/coupons";
import { DEFAULT_SETTINGS, standardDelivery, type StoreSettings } from "@/data/settings";
import { computeTotals, priceLine } from "./pricing";

export const ORDER_STATUSES = [
  { id: "pending", label: "Order placed", description: "We have your order and will confirm it shortly." },
  { id: "confirmed", label: "Confirmed", description: "Your order is confirmed and being prepared." },
  { id: "packed", label: "Packed", description: "Your toys are packed and waiting for the courier." },
  { id: "shipped", label: "Shipped", description: "Your parcel is on its way." },
  { id: "out-for-delivery", label: "Out for delivery", description: "The courier is on the way to you today." },
  { id: "delivered", label: "Delivered", description: "Your order has been delivered." },
] as const;
export type FlowStatus = (typeof ORDER_STATUSES)[number]["id"];
export type OrderStatus = FlowStatus | "cancelled";

/** Cash on delivery: an order is "unpaid" until the courier hands the cash over, and "refunded" if money goes back after a return. */
export const PAYMENT_STATUSES = [
  { id: "unpaid", label: "Unpaid" },
  { id: "paid", label: "Paid" },
  { id: "refunded", label: "Refunded" },
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]["id"];

/** "bank-transfer" becomes "Bank transfer": an old order can carry a value the shop no longer offers, and it should read as what it was. */
const plain = (id: string) => {
  const words = id.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** An order saved before the shop became cash on delivery only may hold a payment status that no longer exists ("awaiting-transfer"); nothing was paid yet, so it counts as unpaid. */
export const knownPaymentStatus = (s: string): PaymentStatus => (PAYMENT_STATUSES.find((x) => x.id === s)?.id ?? "unpaid");

export const statusLabel = (s: OrderStatus) => (s === "cancelled" ? "Cancelled" : ORDER_STATUSES.find((x) => x.id === s)?.label ?? s);
export const paymentLabel = (s: PaymentStatus) => PAYMENT_STATUSES.find((x) => x.id === s)?.label ?? plain(s);
export const paymentMethodLabel = (method: PaymentMethodId) => PAYMENT_METHODS.find((m) => m.id === method)?.label ?? plain(method);

export interface Address {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  province: string;
  postalCode?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  /** which option was bought, so cancelling puts the right stock back */
  variantId?: string;
  variantLabel?: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  number: string;
  createdAt: string;
  status: OrderStatus;
  paymentMethod: PaymentMethodId;
  paymentStatus: PaymentStatus;
  customer: { name: string; email: string; phone: string };
  shipping: Address;
  billing: Address;
  billingSameAsShipping: boolean;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  total: number;
  delivery: { id: DeliveryId; label: string; eta: string };
  giftNote?: string;
  notes?: string;
  timeline: OrderEvent[];
  /** "storefront" = placed in this browser; "sample" = seeded demo data for the admin */
  source: "storefront" | "sample";
}

export type OrderDraft = Omit<Order, "id" | "number" | "createdAt" | "status" | "paymentStatus" | "timeline" | "source">;

export const isCancellable = (o: Pick<Order, "status">) => o.status === "pending" || o.status === "confirmed";

export const formatOrderNumber = (n: number) => `TT-${n}`;

/** Every order is cash on delivery, so it starts unpaid and becomes paid when the courier collects the cash. */
export const initialPaymentStatus = (): PaymentStatus => "unpaid";

/* ------------------------------------------------------------------------ */
/*  Sample orders so the admin dashboard has something to show.             */
/* ------------------------------------------------------------------------ */

const FIRST = ["Ayesha", "Hamza", "Sana", "Bilal", "Maryam", "Usman", "Hira", "Zain", "Fatima", "Ali", "Noor", "Saad", "Iqra", "Danish"];
const LAST = ["Khan", "Raza", "Malik", "Ahmed", "Siddiqui", "Tariq", "Nadeem", "Farooq", "Qureshi", "Hussain", "Butt", "Javed"];
const PLACES: [string, string][] = [
  ["Lahore", "Punjab"], ["Karachi", "Sindh"], ["Islamabad", "Islamabad Capital Territory"], ["Rawalpindi", "Punjab"],
  ["Faisalabad", "Punjab"], ["Multan", "Punjab"], ["Peshawar", "Khyber Pakhtunkhwa"], ["Sialkot", "Punjab"], ["Hyderabad", "Sindh"], ["Quetta", "Balochistan"],
];

function rnd(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function seedOrders(products: ProductSummary[], now = Date.UTC(2026, 11, 3, 10), settings: StoreSettings = DEFAULT_SETTINGS): Order[] {
  const orders: Order[] = [];
  const sellable = products.filter((p) => p.stock > 0);
  const total = 38;
  for (let i = 0; i < total; i++) {
    const age = Math.floor((i / total) * 78 + rnd(i) * 2); // days ago, oldest first
    const daysAgo = 78 - age;
    const createdAt = new Date(now - daysAgo * 86_400_000 - Math.floor(rnd(i + 3) * 40_000_000));
    const first = FIRST[Math.floor(rnd(i + 1) * FIRST.length)];
    const last = LAST[Math.floor(rnd(i + 2) * LAST.length)];
    const [city, province] = PLACES[Math.floor(rnd(i + 5) * PLACES.length)];
    const itemCount = 1 + Math.floor(rnd(i + 7) * 3.4);
    const picked: ProductSummary[] = [];
    for (let k = 0; k < itemCount; k++) {
      const p = sellable[Math.floor(rnd(i * 13 + k * 7 + 11) * sellable.length)];
      if (!picked.includes(p)) picked.push(p);
    }
    const lines = picked.map((p, k) => priceLine(p, undefined, 1 + (rnd(i + k + 17) > 0.8 ? 1 : 0)));
    const withCoupon = rnd(i + 19) > 0.78;
    const method: PaymentMethodId = "cod";
    const delivery: DeliveryId = rnd(i + 29) > 0.85 ? "express" : "standard";
    const totals = computeTotals(lines, { couponCode: withCoupon ? "WELCOME10" : null, coupons: COUPONS, delivery, city, settings });
    const option = settings.delivery.find((d) => d.id === (totals.expressAvailable ? delivery : "standard")) ?? standardDelivery(settings);

    let status: OrderStatus;
    if (daysAgo > 14) status = rnd(i + 31) > 0.06 ? "delivered" : "cancelled";
    else if (daysAgo > 8) status = rnd(i + 31) > 0.1 ? "delivered" : "shipped";
    else if (daysAgo > 5) status = "shipped";
    else if (daysAgo > 3) status = "packed";
    else if (daysAgo > 1) status = "confirmed";
    else status = "pending";

    // cash on delivery: nothing is paid until the parcel is delivered, and a cancelled order never took any money
    const payment: PaymentStatus = status === "delivered" ? "paid" : "unpaid";

    const phone = `03${(10 + (i % 5) * 10)}-${String(1000000 + i * 7919).slice(0, 7)}`;
    const address: Address = { fullName: `${first} ${last}`, phone, line1: `House ${10 + i * 3}, Street ${1 + (i % 9)}`, city, province };

    const flow = ORDER_STATUSES.map((s) => s.id);
    const reached = status === "cancelled" ? 1 : flow.indexOf(status as FlowStatus) + 1;
    const timeline: OrderEvent[] = flow.slice(0, reached).map((s, k) => ({
      status: s,
      at: new Date(createdAt.getTime() + k * 26 * 3_600_000).toISOString(),
    }));
    if (status === "cancelled") timeline.push({ status: "cancelled", at: new Date(createdAt.getTime() + 30 * 3_600_000).toISOString(), note: "Cancelled at the customer's request" });

    orders.push({
      id: `sample-${i + 1}`,
      number: formatOrderNumber(100200 + i),
      createdAt: createdAt.toISOString(),
      status,
      paymentMethod: method,
      paymentStatus: payment,
      customer: { name: `${first} ${last}`, email: `${first}.${last}@example.com`.toLowerCase(), phone },
      shipping: address,
      billing: address,
      billingSameAsShipping: true,
      items: lines.map((l) => ({ productId: l.product.id, name: l.product.name, unitPrice: l.unit, quantity: l.quantity })),
      subtotal: totals.subtotal,
      discount: totals.couponDiscount,
      couponCode: totals.coupon?.code,
      shippingFee: totals.shipping,
      total: totals.total,
      delivery: { id: option.id, label: option.label, eta: option.eta },
      timeline,
      source: "sample",
    });
  }
  return orders;
}

export const FIRST_STOREFRONT_ORDER_NUMBER = 100240;
