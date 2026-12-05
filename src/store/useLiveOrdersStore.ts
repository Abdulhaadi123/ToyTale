"use client";

import { create } from "zustand";
import { api } from "@/lib/api";
import type { Order } from "@/lib/commerce/orders";

/**
 * Orders read from the server while Firebase is on: the shop owner's list and a signed-in customer's own list. They are
 * kept in memory only (never saved in the browser), because they hold other people's names and addresses.
 */
interface LiveOrdersState {
  admin: Order[] | null;
  adminError: string;
  mine: Order[] | null;
  mineError: string;
  loadAdmin: () => Promise<void>;
  loadMine: () => Promise<void>;
  /** swap in an order the server just returned (after a status change or a cancellation) */
  upsert: (order: Order) => void;
  clear: () => void;
}

const replace = (list: Order[] | null, order: Order) => (list ? list.map((o) => (o.id === order.id ? order : o)) : list);

export const useLiveOrdersStore = create<LiveOrdersState>()((set) => ({
  admin: null,
  adminError: "",
  mine: null,
  mineError: "",
  loadAdmin: async () => {
    const res = await api<{ orders: Order[] }>("GET", "/api/admin/orders");
    set(res.ok ? { admin: res.data.orders, adminError: "" } : { adminError: res.error });
  },
  loadMine: async () => {
    const res = await api<{ orders: Order[] }>("GET", "/api/orders");
    set(res.ok ? { mine: res.data.orders, mineError: "" } : { mineError: res.error });
  },
  upsert: (order) => set((s) => ({ admin: replace(s.admin, order), mine: replace(s.mine, order) })),
  clear: () => set({ admin: null, adminError: "", mine: null, mineError: "" }),
}));
