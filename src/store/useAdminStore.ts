"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CategoryId, ProductSummary } from "@/data/catalog";
import { COUPONS, type Coupon } from "@/data/coupons";
import type { Review, ReviewStatus } from "@/data/reviews";

/** Changes the admin makes to catalog products. Stored in this browser only. */
export interface ProductEdit {
  name?: string;
  tagline?: string;
  price?: number;
  /** null clears a sale price */
  salePrice?: number | null;
  hidden?: boolean;
  categories?: CategoryId[];
}

/** A product added in the admin. Same shape as a catalog product plus its page content. */
export interface CreatedProduct extends ProductSummary {
  description: string;
  box: string[];
}

interface AdminState {
  edits: Record<string, ProductEdit>;
  created: CreatedProduct[];
  /** live stock by product id (admin edits and orders write here) */
  stock: Record<string, number>;
  hiddenCategories: Record<string, boolean>;
  coupons: Coupon[];
  /** reviews written in this browser */
  localReviews: Review[];
  /** moderation decisions for any review id */
  reviewStatus: Record<string, ReviewStatus>;

  editProduct: (id: string, patch: ProductEdit) => void;
  setStock: (id: string, qty: number) => void;
  adjustStock: (id: string, delta: number) => void;
  createProduct: (p: CreatedProduct) => void;
  updateCreated: (id: string, patch: Partial<CreatedProduct>) => void;
  removeCreated: (id: string) => void;
  setCategoryHidden: (id: string, hidden: boolean) => void;
  upsertCoupon: (c: Coupon) => void;
  removeCoupon: (code: string) => void;
  addReview: (r: Review) => void;
  setReviewStatus: (id: string, status: ReviewStatus) => void;
  resetDemoData: () => void;
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set) => ({
      edits: {},
      created: [],
      stock: {},
      hiddenCategories: {},
      coupons: COUPONS,
      localReviews: [],
      reviewStatus: {},

      editProduct: (id, patch) => set((s) => ({ edits: { ...s.edits, [id]: { ...s.edits[id], ...patch } } })),
      setStock: (id, qty) => set((s) => ({ stock: { ...s.stock, [id]: Math.max(0, Math.round(qty)) } })),
      adjustStock: (id, delta) =>
        set((s) => {
          const created = s.created.find((p) => p.id === id);
          const base = s.stock[id] ?? created?.stock ?? 0;
          return { stock: { ...s.stock, [id]: Math.max(0, base + delta) } };
        }),
      createProduct: (p) => set((s) => ({ created: [p, ...s.created] })),
      updateCreated: (id, patch) => set((s) => ({ created: s.created.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      removeCreated: (id) => set((s) => ({ created: s.created.filter((p) => p.id !== id) })),
      setCategoryHidden: (id, hidden) => set((s) => ({ hiddenCategories: { ...s.hiddenCategories, [id]: hidden } })),
      upsertCoupon: (c) =>
        set((s) => ({
          coupons: s.coupons.some((x) => x.code === c.code) ? s.coupons.map((x) => (x.code === c.code ? c : x)) : [...s.coupons, c],
        })),
      removeCoupon: (code) => set((s) => ({ coupons: s.coupons.filter((c) => c.code !== code) })),
      addReview: (r) => set((s) => ({ localReviews: [r, ...s.localReviews] })),
      setReviewStatus: (id, status) => set((s) => ({ reviewStatus: { ...s.reviewStatus, [id]: status } })),
      resetDemoData: () =>
        set({ edits: {}, created: [], stock: {}, hiddenCategories: {}, coupons: COUPONS, localReviews: [], reviewStatus: {} }),
    }),
    { name: "toytale-admin-v1", version: 1 }
  )
);
