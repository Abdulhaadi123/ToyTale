"use client";

import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toyById, type CurrencyCode } from "@/data/toys";
import { summarizeBox, type BoxSummary } from "@/lib/box";
import { useHydrated } from "@/hooks/useHydrated";

export interface BoxItem {
  id: string;
  quantity: number;
}

interface ToyBoxState {
  items: BoxItem[];
  currency: CurrencyCode;
  soundEnabled: boolean;
  giftWrap: boolean;
  giftNote: string;
  drawerOpen: boolean;
  /** id of the last toy added (drives toasts / dock celebration) */
  lastAddedId: string | null;
  /** increments on every add so the dock can re-trigger its bounce */
  pulse: number;

  addToBox: (id: string) => void;
  removeFromBox: (id: string) => void;
  changeQuantity: (id: string, delta: number) => void;
  clearBox: () => void;
  setCurrency: (currency: CurrencyCode) => void;
  toggleCurrency: () => void;
  toggleSound: () => void;
  setGiftWrap: (value: boolean) => void;
  setGiftNote: (value: string) => void;
  setDrawerOpen: (open: boolean) => void;
}

export const useToyBoxStore = create<ToyBoxState>()(
  persist(
    (set) => ({
      items: [],
      currency: "PKR",
      soundEnabled: true,
      giftWrap: false,
      giftNote: "",
      drawerOpen: false,
      lastAddedId: null,
      pulse: 0,

      addToBox: (id) =>
        set((s) => {
          if (!toyById(id)) return s;
          const existing = s.items.find((i) => i.id === id);
          return {
            lastAddedId: id,
            pulse: s.pulse + 1,
            items: existing
              ? s.items.map((i) =>
                  i.id === id ? { ...i, quantity: Math.min(9, i.quantity + 1) } : i
                )
              : [...s.items, { id, quantity: 1 }],
          };
        }),
      removeFromBox: (id) =>
        set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      changeQuantity: (id, delta) =>
        set((s) => ({
          items: s.items
            .map((i) =>
              i.id === id
                ? { ...i, quantity: Math.min(9, i.quantity + delta) }
                : i
            )
            .filter((i) => i.quantity > 0),
        })),
      clearBox: () => set({ items: [], giftNote: "", giftWrap: false }),
      setCurrency: (currency) => set({ currency }),
      toggleCurrency: () =>
        set((s) => ({ currency: s.currency === "PKR" ? "USD" : "PKR" })),
      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
      setGiftWrap: (giftWrap) => set({ giftWrap }),
      setGiftNote: (giftNote) => set({ giftNote: giftNote.slice(0, 160) }),
      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
    }),
    {
      name: "toytale-toybox-v2",
      version: 2,
      partialize: (s) => ({
        items: s.items,
        currency: s.currency,
        soundEnabled: s.soundEnabled,
        giftWrap: s.giftWrap,
        giftNote: s.giftNote,
      }),
      // Drop anything that is no longer in the catalog.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ToyBoxState>;
        const items = Array.isArray(p.items)
          ? p.items.filter(
              (i): i is BoxItem =>
                !!i && typeof i.id === "string" && !!toyById(i.id) && i.quantity > 0
            )
          : [];
        return { ...current, ...p, items };
      },
    }
  )
);

/** Box totals, safe for SSR (empty until hydrated so markup always matches). */
export function useBoxSummary(): BoxSummary {
  const items = useToyBoxStore((s) => s.items);
  const hydrated = useHydrated();
  return useMemo(() => summarizeBox(hydrated ? items : []), [hydrated, items]);
}

/** The display currency, safe for SSR. */
export function useCurrency(): CurrencyCode {
  const currency = useToyBoxStore((s) => s.currency);
  const hydrated = useHydrated();
  return hydrated ? currency : "PKR";
}
