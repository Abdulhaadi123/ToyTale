import type { Order, OrderStatus, PaymentStatus } from "@/lib/commerce/orders";

const DAY = 86_400_000;
const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Money that is (or will be) earned: everything except cancelled orders. */
export const revenueOf = (orders: Order[]) => orders.reduce((n, o) => (o.status === "cancelled" ? n : n + o.total), 0);

/** The latest day with an order, so the demo charts always end on "today" of the data. */
export function lastDay(orders: Order[]): number {
  const t = orders.reduce((m, o) => Math.max(m, Date.parse(o.createdAt)), 0);
  return t ? Date.parse(dayKey(t)) : Date.parse(dayKey(Date.now()));
}

export interface DayPoint {
  date: string;
  revenue: number;
  orders: number;
}

export function dailyRevenue(orders: Order[], days = 30): DayPoint[] {
  const end = lastDay(orders);
  const points = new Map<string, DayPoint>();
  for (let i = days - 1; i >= 0; i--) {
    const k = dayKey(end - i * DAY);
    points.set(k, { date: k, revenue: 0, orders: 0 });
  }
  for (const o of orders) {
    if (o.status === "cancelled") continue;
    const p = points.get(dayKey(Date.parse(o.createdAt)));
    if (p) {
      p.revenue += o.total;
      p.orders += 1;
    }
  }
  return [...points.values()];
}

export function countBy<T extends string>(orders: Order[], pick: (o: Order) => T): Record<string, number> {
  const out: Record<string, number> = {};
  for (const o of orders) out[pick(o)] = (out[pick(o)] ?? 0) + 1;
  return out;
}

export const statusCounts = (orders: Order[]) => countBy<OrderStatus>(orders, (o) => o.status);
export const paymentCounts = (orders: Order[]) => countBy<PaymentStatus>(orders, (o) => o.paymentStatus);

export function topProducts(orders: Order[], n = 5) {
  const map = new Map<string, { productId: string; name: string; units: number; revenue: number }>();
  for (const o of orders) {
    if (o.status === "cancelled") continue;
    for (const i of o.items) {
      const e = map.get(i.productId) ?? { productId: i.productId, name: i.name, units: 0, revenue: 0 };
      e.units += i.quantity;
      e.revenue += i.quantity * i.unitPrice;
      map.set(i.productId, e);
    }
  }
  return [...map.values()].sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, n);
}

export interface CustomerRow {
  email: string;
  name: string;
  phone: string;
  city: string;
  orders: number;
  spent: number;
  last: string;
  /** has a profile (account) in this browser */
  hasAccount: boolean;
}

export function customersFrom(orders: Order[], accounts: { email: string; name: string; phone: string; createdAt: string }[]): CustomerRow[] {
  const map = new Map<string, CustomerRow>();
  for (const o of orders) {
    const k = o.customer.email.trim().toLowerCase();
    const e = map.get(k) ?? { email: o.customer.email, name: o.customer.name, phone: o.customer.phone, city: o.shipping.city, orders: 0, spent: 0, last: o.createdAt, hasAccount: false };
    e.orders += 1;
    if (o.status !== "cancelled") e.spent += o.total;
    if (o.createdAt > e.last) e.last = o.createdAt;
    map.set(k, e);
  }
  for (const a of accounts) {
    const k = a.email.trim().toLowerCase();
    const e = map.get(k);
    if (e) e.hasAccount = true;
    else map.set(k, { email: a.email, name: a.name, phone: a.phone, city: "", orders: 0, spent: 0, last: a.createdAt, hasAccount: true });
  }
  return [...map.values()].sort((a, b) => b.last.localeCompare(a.last));
}
