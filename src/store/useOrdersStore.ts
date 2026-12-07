"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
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
  place: (draft: OrderDraft) => Order;
  setStatus: (id: string, status: OrderStatus, note?: string) => void;
  setPayment: (id: string, status: PaymentStatus) => void;
  /** back to the sample orders (used by the admin's reset button) */
  reset: () => void;
}

const uid = () => `ord_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const useOrdersStore = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: seedOrders(),
      counter: FIRST_STOREFRONT_ORDER_NUMBER,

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

      reset: () => set({ orders: seedOrders(), counter: FIRST_STOREFRONT_ORDER_NUMBER }),

      setPayment: (id, paymentStatus) =>
        set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, paymentStatus } : o)) })),
    }),
    { name: "toytale-orders-v1", version: 1 }
  )
);
