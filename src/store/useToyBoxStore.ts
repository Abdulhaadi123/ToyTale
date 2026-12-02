"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AgeGroupId, CurrencyCode, ToyProduct } from "@/data/toys";

export interface CartItem {
  toy: ToyProduct;
  quantity: number;
}

interface ToyBoxState {
  items: CartItem[];
  currency: CurrencyCode;
  soundEnabled: boolean;
  giftWrap: boolean;
  giftNote: string;
  isDrawerOpen: boolean;
  activeAgeFilter: "all" | AgeGroupId;
  inspectingToy: ToyProduct | null;
  lastAddedId: string | null;

  setCurrency: (currency: CurrencyCode) => void;
  toggleCurrency: () => void;
  toggleSound: () => void;
  setGiftWrap: (enabled: boolean) => void;
  setGiftNote: (note: string) => void;
  setDrawerOpen: (open: boolean) => void;
  setActiveAgeFilter: (filter: "all" | AgeGroupId) => void;
  setInspectingToy: (toy: ToyProduct | null) => void;

  addToBox: (toy: ToyProduct) => void;
  removeFromBox: (toyId: string) => void;
  updateQuantity: (toyId: string, delta: number) => void;
  clearBox: () => void;
}

export const useToyBoxStore = create<ToyBoxState>()(
  persist(
    (set) => ({
      items: [],
      currency: "PKR",
      soundEnabled: true,
      giftWrap: false,
      giftNote: "",
      isDrawerOpen: false,
      activeAgeFilter: "all",
      inspectingToy: null,
      lastAddedId: null,

      setCurrency: (currency) => set({ currency }),
      toggleCurrency: () =>
        set((state) => ({
          currency: state.currency === "PKR" ? "USD" : "PKR",
        })),
      toggleSound: () =>
        set((state) => ({ soundEnabled: !state.soundEnabled })),
      setGiftWrap: (giftWrap) => set({ giftWrap }),
      setGiftNote: (giftNote) => set({ giftNote }),
      setDrawerOpen: (isDrawerOpen) => set({ isDrawerOpen }),
      setActiveAgeFilter: (activeAgeFilter) => set({ activeAgeFilter }),
      setInspectingToy: (inspectingToy) => set({ inspectingToy }),

      addToBox: (toy) =>
        set((state) => {
          const existing = state.items.find((item) => item.toy.id === toy.id);
          if (existing) {
            return {
              lastAddedId: toy.id,
              items: state.items.map((item) =>
                item.toy.id === toy.id
                  ? { ...item, quantity: item.quantity + 1 }
                  : item
              ),
            };
          }
          return {
            lastAddedId: toy.id,
            items: [...state.items, { toy, quantity: 1 }],
          };
        }),

      removeFromBox: (toyId) =>
        set((state) => ({
          items: state.items.filter((item) => item.toy.id !== toyId),
        })),

      updateQuantity: (toyId, delta) =>
        set((state) => ({
          items: state.items
            .map((item) =>
              item.toy.id === toyId
                ? { ...item, quantity: item.quantity + delta }
                : item
            )
            .filter((item) => item.quantity > 0),
        })),

      clearBox: () => set({ items: [], giftNote: "", giftWrap: false }),
    }),
    {
      name: "toytale-toybox-v1",
      partialize: (state) => ({
        items: state.items,
        currency: state.currency,
        soundEnabled: state.soundEnabled,
        giftWrap: state.giftWrap,
        giftNote: state.giftNote,
      }),
    }
  )
);
