"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { clientCatalog, clientIsLive } from "@/lib/commerce/registry";
import type { Coupon } from "@/data/coupons";
import type { DeliveryId } from "@/data/store";
import { MAX_QTY, lineKey } from "@/lib/commerce/pricing";
import { useAdminStore } from "./useAdminStore";

export interface CartLine {
  key: string;
  productId: string;
  variantId?: string;
  quantity: number;
}

export type AddResult = { ok: true; capped: boolean } | { ok: false; reason: "unknown" | "sold-out" };

interface CartState {
  lines: CartLine[];
  couponCode: string | null;
  /** with Firebase on: the rules of the coupon the server accepted, so the cart can show the discount (the order is re-checked on the server) */
  couponDef: Coupon | null;
  delivery: DeliveryId;
  giftWrap: boolean;
  giftNote: string;
  drawerOpen: boolean;
  /** id of the last product added (drives the dock celebration) */
  lastAddedId: string | null;
  /** increments on every add so the dock can re-trigger its bounce */
  pulse: number;
  soundEnabled: boolean;

  addItem: (productId: string, opts?: { variantId?: string; quantity?: number }) => AddResult;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  clear: () => void;
  applyCoupon: (code: string) => void;
  setCoupon: (coupon: Coupon) => void;
  removeCoupon: () => void;
  setDelivery: (id: DeliveryId) => void;
  setGiftWrap: (v: boolean) => void;
  setGiftNote: (v: string) => void;
  setDrawerOpen: (open: boolean) => void;
  toggleSound: () => void;
}

/** Units that can still be bought: live stock from the admin/inventory overrides, else the catalog. */
export function availableFor(productId: string, variantId?: string): number {
  const live = clientIsLive();
  const created = live ? undefined : useAdminStore.getState().created.find((p) => p.id === productId);
  const product = clientCatalog().byId[productId] ?? created;
  if (!product) return 0;
  const base = (live ? undefined : useAdminStore.getState().stock[productId]) ?? product.stock;
  const option = product.variants?.options.find((o) => o.id === variantId);
  return option?.stock !== undefined ? Math.min(option.stock, base) : base;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      couponCode: null,
      couponDef: null,
      delivery: "standard",
      giftWrap: false,
      giftNote: "",
      drawerOpen: false,
      lastAddedId: null,
      pulse: 0,
      soundEnabled: true,

      addItem: (productId, opts = {}) => {
        const created = !clientIsLive() && useAdminStore.getState().created.some((p) => p.id === productId);
        if (!clientCatalog().byId[productId] && !created) return { ok: false, reason: "unknown" };
        const avail = availableFor(productId, opts.variantId);
        if (avail <= 0) return { ok: false, reason: "sold-out" };
        const key = lineKey(productId, opts.variantId);
        const add = Math.max(1, opts.quantity ?? 1);
        const cap = Math.min(MAX_QTY, avail);
        let capped = false;
        set((s) => {
          const existing = s.lines.find((l) => l.key === key);
          const next = Math.min(cap, (existing?.quantity ?? 0) + add);
          capped = (existing?.quantity ?? 0) + add > cap;
          return {
            lastAddedId: productId,
            pulse: s.pulse + 1,
            lines: existing
              ? s.lines.map((l) => (l.key === key ? { ...l, quantity: next } : l))
              : [...s.lines, { key, productId, variantId: opts.variantId, quantity: next }],
          };
        });
        return { ok: true, capped };
      },
      setQuantity: (key, quantity) =>
        set((s) => ({
          lines: s.lines
            .map((l) => {
              if (l.key !== key) return l;
              const cap = Math.min(MAX_QTY, Math.max(1, availableFor(l.productId, l.variantId)));
              return { ...l, quantity: Math.max(0, Math.min(cap, quantity)) };
            })
            .filter((l) => l.quantity > 0),
        })),
      removeLine: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [], couponCode: null, couponDef: null, giftNote: "", giftWrap: false }),
      applyCoupon: (code) => set({ couponCode: code.trim().toUpperCase() || null, couponDef: null }),
      setCoupon: (coupon) => set({ couponCode: coupon.code, couponDef: coupon }),
      removeCoupon: () => set({ couponCode: null, couponDef: null }),
      setDelivery: (delivery) => set({ delivery }),
      setGiftWrap: (giftWrap) => set({ giftWrap }),
      setGiftNote: (giftNote) => set({ giftNote: giftNote.slice(0, 160) }),
      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
    }),
    {
      name: "toytale-cart-v3",
      version: 3,
      partialize: (s) => ({
        lines: s.lines,
        couponCode: s.couponCode,
        couponDef: s.couponDef,
        delivery: s.delivery,
        giftWrap: s.giftWrap,
        giftNote: s.giftNote,
        soundEnabled: s.soundEnabled,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<CartState>;
        const lines = Array.isArray(p.lines)
          ? p.lines.filter(
              (l): l is CartLine =>
                !!l && typeof l.productId === "string" && l.quantity > 0
            )
          : [];
        return { ...current, ...p, lines };
      },
    }
  )
);
