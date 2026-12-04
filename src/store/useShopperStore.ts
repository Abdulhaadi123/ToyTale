"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export const COMPARE_MAX = 4;
const RECENT_MAX = 12;

interface WishlistState {
  ids: string[];
  toggle: (id: string) => boolean;
  remove: (id: string) => void;
  clear: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      /** returns true when the product is now saved */
      toggle: (id) => {
        const saved = get().ids.includes(id);
        set({ ids: saved ? get().ids.filter((x) => x !== id) : [id, ...get().ids] });
        return !saved;
      },
      remove: (id) => set((s) => ({ ids: s.ids.filter((x) => x !== id) })),
      clear: () => set({ ids: [] }),
    }),
    { name: "toytale-wishlist-v1", version: 1 }
  )
);

interface CompareState {
  ids: string[];
  /** "added" | "removed" | "full" */
  toggle: (id: string) => "added" | "removed" | "full";
  remove: (id: string) => void;
  clear: () => void;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) => {
        const { ids } = get();
        if (ids.includes(id)) {
          set({ ids: ids.filter((x) => x !== id) });
          return "removed";
        }
        if (ids.length >= COMPARE_MAX) return "full";
        set({ ids: [...ids, id] });
        return "added";
      },
      remove: (id) => set((s) => ({ ids: s.ids.filter((x) => x !== id) })),
      clear: () => set({ ids: [] }),
    }),
    { name: "toytale-compare-v1", version: 1 }
  )
);

interface RecentState {
  ids: string[];
  push: (id: string) => void;
  clear: () => void;
}

export const useRecentStore = create<RecentState>()(
  persist(
    (set) => ({
      ids: [],
      push: (id) => set((s) => ({ ids: [id, ...s.ids.filter((x) => x !== id)].slice(0, RECENT_MAX) })),
      clear: () => set({ ids: [] }),
    }),
    { name: "toytale-recent-v1", version: 1 }
  )
);

interface NewsletterState {
  emails: string[];
  subscribe: (email: string) => void;
}

/** Newsletter sign-ups are only remembered in this browser. There is no mailing list behind it yet. */
export const useNewsletterStore = create<NewsletterState>()(
  persist(
    (set) => ({
      emails: [],
      subscribe: (email) => set((s) => (s.emails.includes(email) ? s : { emails: [...s.emails, email] })),
    }),
    { name: "toytale-newsletter-v1", version: 1 }
  )
);
