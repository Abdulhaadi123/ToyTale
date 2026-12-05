"use client";

import { useEffect } from "react";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useHydrated } from "@/hooks/useHydrated";
import { useLiveOrdersStore } from "@/store/useLiveOrdersStore";
import { useOrdersStore } from "@/store/useOrdersStore";
import type { Order } from "./orders";

export interface OrderFeed {
  orders: Order[];
  /** false until the orders are known (so a screen doesn't flash "no orders") */
  ready: boolean;
  error: string;
  reload: () => void;
}

const NONE: Order[] = [];

/** Every order, for the admin's screens: the server's list with Firebase on, the browser's sample and demo orders otherwise. */
export function useAdminOrders(): OrderFeed {
  const live = useBackendLive();
  const hydrated = useHydrated();
  const demo = useOrdersStore((s) => s.orders);
  const loaded = useLiveOrdersStore((s) => s.admin);
  const error = useLiveOrdersStore((s) => s.adminError);
  const load = useLiveOrdersStore((s) => s.loadAdmin);
  useEffect(() => {
    if (live) void load();
  }, [live, load]);
  if (!live) return { orders: demo, ready: hydrated, error: "", reload: () => undefined };
  return { orders: loaded ?? NONE, ready: loaded !== null, error, reload: () => void load() };
}

/** The signed-in customer's own orders (from the server with Firebase on; placed with the same email in this browser otherwise). */
export function useCustomerOrders(email: string): OrderFeed {
  const live = useBackendLive();
  const demo = useOrdersStore((s) => s.orders);
  const hydrated = useHydrated();
  const loaded = useLiveOrdersStore((s) => s.mine);
  const error = useLiveOrdersStore((s) => s.mineError);
  const load = useLiveOrdersStore((s) => s.loadMine);
  useEffect(() => {
    if (live) void load();
  }, [live, load]);
  if (!live) {
    const wanted = email.trim().toLowerCase();
    return { orders: demo.filter((o) => o.source === "storefront" && o.customer.email.trim().toLowerCase() === wanted), ready: hydrated, error: "", reload: () => undefined };
  }
  return { orders: loaded ?? NONE, ready: loaded !== null, error, reload: () => void load() };
}
