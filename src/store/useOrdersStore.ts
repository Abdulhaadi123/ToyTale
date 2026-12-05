"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ProductSummary } from "@/data/catalog";
import {
  FIRST_STOREFRONT_ORDER_NUMBER,
  formatOrderNumber,
  initialPaymentStatus,
  seedOrders,
  type Order,
  type OrderDraft,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/commerce/orders";

interface OrdersState {
  orders: Order[];
  counter: number;
  /** the sample orders have been added (demo mode only; a live shop starts with no orders) */
  seeded: boolean;
  /** add the sample orders once, from the catalogue's products */
  ensureSeed: (products: ProductSummary[]) => void;
  place: (draft: OrderDraft) => Order;
  /** keep (or refresh) a copy of an order the server returned, so its confirmation page works after a reload */
  upsert: (order: Order) => void;
  setStatus: (id: string, status: OrderStatus, note?: string) => void;
  setPayment: (id: string, status: PaymentStatus) => void;
  /** back to the sample orders (used by the admin's reset button) */
  reset: (products: ProductSummary[]) => void;
}

const uid = () => `ord_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const useOrdersStore = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: [],
      counter: FIRST_STOREFRONT_ORDER_NUMBER,
      seeded: false,

      ensureSeed: (products) => {
        const s = get();
        // people who already have saved orders from an earlier visit keep exactly what they had
        if (s.seeded || s.orders.length > 0) {
          if (!s.seeded) set({ seeded: true });
          return;
        }
        set({ orders: seedOrders(products), seeded: true });
      },

      place: (draft) => {
        const now = new Date().toISOString();
        const number = get().counter + 1;
        const order: Order = {
          ...draft,
          id: uid(),
          number: formatOrderNumber(number),
          createdAt: now,
          status: "pending",
          paymentStatus: initialPaymentStatus(draft.paymentMethod),
          timeline: [{ status: "pending", at: now }],
          source: "storefront",
        };
        set((s) => ({ orders: [order, ...s.orders], counter: number }));
        return order;
      },

      upsert: (order) => set((s) => ({ orders: s.orders.some((o) => o.id === order.id) ? s.orders.map((o) => (o.id === order.id ? order : o)) : [order, ...s.orders] })),

      setStatus: (id, status, note) =>
        set((s) => ({
          orders: s.orders.map((o) => {
            if (o.id !== id) return o;
            const at = new Date().toISOString();
            let paymentStatus = o.paymentStatus;
            if (status === "delivered" && o.paymentMethod === "cod") paymentStatus = "paid";
            if (status === "cancelled" && o.paymentStatus === "paid") paymentStatus = "refunded";
            return { ...o, status, paymentStatus, timeline: [...o.timeline, { status, at, note }] };
          }),
        })),

      reset: (products) => set({ orders: seedOrders(products), counter: FIRST_STOREFRONT_ORDER_NUMBER, seeded: true }),

      setPayment: (id, paymentStatus) =>
        set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, paymentStatus } : o)) })),
    }),
    { name: "toytale-orders-v1", version: 1 }
  )
);
