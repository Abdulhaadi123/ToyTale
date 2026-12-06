"use client";

import { useCallback, useEffect, useState } from "react";
import type { ProductDoc } from "@/data/catalog/doc";
import type { CategoryDef } from "@/data/catalog/categories";
import type { CollectionDef } from "@/data/catalog/collections";
import type { ContentKey, SiteContent } from "@/data/content";
import type { Coupon } from "@/data/coupons";
import type { Review, ReviewStatus } from "@/data/reviews";
import type { StoreSettings } from "@/data/settings";
import { api, type ApiResult } from "@/lib/api";

/** What the admin screens send for a product (the same shape the server checks). */
export interface ProductForm {
  name: string;
  tag: string;
  brand: string;
  cats: string[];
  age: [number, number];
  price: number;
  sale?: number | null;
  stock: number;
  skills: string[];
  purposes: string[];
  desc: string;
  box: string[];
  mat: string;
  dims?: string;
  weight?: string;
  pcs?: string;
  power?: string;
  variants?: { id: string; label: string; options: { id: string; label: string; swatch?: string; priceDelta?: number; stock?: number }[] } | null;
  photo?: { src: string; focus: { x: number; y: number; zoom: number } } | null;
  art?: string;
  pal?: string;
  trending: boolean;
  bestseller: boolean;
  published: boolean;
}

/** A coupon as the admin sees it: its rules plus how often it has been used. */
export interface CouponRow extends Coupon {
  usageLimit?: number;
  usageCount: number;
  expiresAt?: string;
  createdAt: string;
}

export interface CouponForm {
  code: string;
  label: string;
  type: Coupon["type"];
  value: number;
  minSubtotal: number;
  maxDiscount?: number | null;
  categories?: string[] | null;
  active: boolean;
  usageLimit?: number | null;
  expiresAt?: string | null;
}

/** A customer review as the admin sees it. */
export interface ReviewRow extends Review {
  uid: string | null;
  verified: boolean;
  createdAt: string;
}

export interface MessageRow {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
  status: "new" | "done";
  uid: string | null;
}

export interface SubscriberRow {
  id: string;
  email: string;
  subscribedAt: string;
  source: string;
}

/** A category as the admin sees it. */
export interface CategoryRow extends CategoryDef {
  /** made by the owner (it can be deleted); the shipped ones can be hidden or put back to normal instead */
  custom: boolean;
  /** a shipped category the owner has edited */
  modified: boolean;
  productCount: number;
}
export interface CategoryForm {
  name: string;
  blurb: string;
  guide: [string, string];
  art: string;
  pal: string;
  tint: string;
}

/** A collection as the admin sees it. */
export interface CollectionRow extends CollectionDef {
  hidden: boolean;
  custom: boolean;
  modified: boolean;
}
export interface CollectionForm {
  name: string;
  kicker: string;
  blurb: string;
  storyLine: string;
  art: string;
  pal: string;
  tint: string;
  productIds: string[];
}

/** The page text as the admin sees it: what the shop shows now, the original wording, and which parts were changed. */
export interface ContentView {
  content: SiteContent;
  defaults: SiteContent;
  saved: Partial<Record<ContentKey, string>>;
  tokens: { name: string; label: string; value: string }[];
}

/** What visitors search for, for one period (0 days = all time). */
export interface SearchRow {
  id: string;
  term: string;
  count: number;
  noResults: number;
  lastResults: number;
  lastAt: string;
}
export interface SearchReport {
  days: number;
  rows: SearchRow[];
  totals: { searches: number; terms: number; noResults: number };
}

export interface AccountRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  newsletter: boolean;
  createdAt: string;
  addresses: number;
}

export interface ImportResult {
  products: { created: number; skipped: number; replaced: number };
  coupons: { created: number; skipped: number };
  settingsCreated: boolean;
}

export const adminApi = {
  list: () => api<{ products: ProductDoc[]; imported: boolean; storage: boolean }>("GET", "/api/admin/products"),
  create: (input: ProductForm) => api<{ product: ProductDoc }>("POST", "/api/admin/products", input),
  update: (id: string, input: ProductForm) => api<{ product: ProductDoc }>("PUT", `/api/admin/products/${encodeURIComponent(id)}`, input),
  patch: (id: string, change: Partial<{ stock: number; published: boolean; price: number; sale: number | null }>) =>
    api<{ product: ProductDoc }>("PATCH", `/api/admin/products/${encodeURIComponent(id)}`, change),
  remove: (id: string) => api<{ ok: true }>("DELETE", `/api/admin/products/${encodeURIComponent(id)}`),
  settings: () => api<{ settings: StoreSettings }>("GET", "/api/admin/settings"),
  saveSettings: (change: Partial<StoreSettings>) => api<{ settings: StoreSettings }>("PUT", "/api/admin/settings", change),
  importStarter: (opts: { samples: boolean; overwrite: boolean; toys?: "all" | "story" }) => api<{ result: ImportResult }>("POST", "/api/admin/import", opts),
  reviews: () => api<{ reviews: ReviewRow[] }>("GET", "/api/admin/reviews"),
  setReviewStatus: (id: string, status: ReviewStatus) => api<{ review: ReviewRow }>("PATCH", `/api/admin/reviews/${encodeURIComponent(id)}`, { status }),
  removeReview: (id: string) => api<{ ok: true }>("DELETE", `/api/admin/reviews/${encodeURIComponent(id)}`),
  removeSampleContent: () => api<{ removed: { products: number } }>("POST", "/api/admin/sample-content", {}),
  messages: () => api<{ messages: MessageRow[] }>("GET", "/api/admin/messages"),
  setMessageStatus: (id: string, status: "new" | "done") => api<{ message: MessageRow }>("PATCH", `/api/admin/messages/${encodeURIComponent(id)}`, { status }),
  removeMessage: (id: string) => api<{ ok: true }>("DELETE", `/api/admin/messages/${encodeURIComponent(id)}`),
  subscribers: () => api<{ subscribers: SubscriberRow[] }>("GET", "/api/admin/subscribers"),
  removeSubscriber: (id: string) => api<{ ok: true }>("DELETE", `/api/admin/subscribers/${encodeURIComponent(id)}`),
  categories: () => api<{ categories: CategoryRow[]; hidden: string[] }>("GET", "/api/admin/categories"),
  createCategory: (input: CategoryForm) => api<{ category: CategoryRow }>("POST", "/api/admin/categories", input),
  updateCategory: (id: string, patch: Partial<CategoryForm>) => api<{ ok: true }>("PUT", `/api/admin/categories/${encodeURIComponent(id)}`, patch),
  removeCategory: (id: string) => api<{ ok: true; result: "deleted" | "reset" }>("DELETE", `/api/admin/categories/${encodeURIComponent(id)}`),
  reorderCategories: (ids: string[]) => api<{ ok: true }>("PUT", "/api/admin/category-order", { ids }),
  collections: () => api<{ collections: CollectionRow[] }>("GET", "/api/admin/collections"),
  createCollection: (input: CollectionForm) => api<{ collection: CollectionRow }>("POST", "/api/admin/collections", input),
  updateCollection: (id: string, patch: Partial<CollectionForm & { hidden: boolean }>) => api<{ ok: true }>("PUT", `/api/admin/collections/${encodeURIComponent(id)}`, patch),
  removeCollection: (id: string) => api<{ ok: true; result: "deleted" | "reset" }>("DELETE", `/api/admin/collections/${encodeURIComponent(id)}`),
  reorderCollections: (ids: string[]) => api<{ ok: true }>("PUT", "/api/admin/collection-order", { ids }),
  content: () => api<ContentView>("GET", "/api/admin/content"),
  saveContent: (key: ContentKey, data: unknown) => api<{ ok: true; data: unknown }>("PUT", `/api/admin/content/${encodeURIComponent(key)}`, data),
  resetContent: (key: ContentKey) => api<{ ok: true }>("DELETE", `/api/admin/content/${encodeURIComponent(key)}`),
  searches: (days: number) => api<SearchReport>("GET", `/api/admin/searches?days=${days}`),
  removeSearch: (id: string) => api<{ ok: true }>("DELETE", `/api/admin/searches/${encodeURIComponent(id)}`),
  clearSearches: () => api<{ removed: number }>("DELETE", "/api/admin/searches"),
  customers: () => api<{ customers: AccountRow[] }>("GET", "/api/admin/customers"),
  coupons: () => api<{ coupons: CouponRow[] }>("GET", "/api/admin/coupons"),
  createCoupon: (input: CouponForm) => api<{ coupon: CouponRow }>("POST", "/api/admin/coupons", input),
  updateCoupon: (code: string, patch: Partial<Omit<CouponForm, "code">>) => api<{ coupon: CouponRow }>("PATCH", `/api/admin/coupons/${encodeURIComponent(code)}`, patch),
  removeCoupon: (code: string) => api<{ ok: true }>("DELETE", `/api/admin/coupons/${encodeURIComponent(code)}`),
};

/** Uploads one picture (already shrunk in the browser) and returns the address it can be shown from. */
export async function uploadPhoto(file: Blob, name = "photo"): Promise<ApiResult<{ url: string }>> {
  try {
    const form = new FormData();
    form.append("file", file, name);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form, credentials: "same-origin" });
    const json = (await res.json().catch(() => null)) as { url?: string; error?: { message?: string } } | null;
    if (res.ok && json?.url) return { ok: true, data: { url: json.url } };
    return { ok: false, status: res.status, error: json?.error?.message ?? "The upload didn't work. Please try again." };
  } catch {
    return { ok: false, status: 0, error: "We couldn't reach the server. Check your connection and try again." };
  }
}

/**
 * Shrinks a picture before it is uploaded: at most 1600 px on the long side, re-saved as WebP. Phone photos are often
 * 5 to 10 MB, far over the upload limit, and a shop picture never needs to be bigger than this.
 */
export async function shrinkPicture(file: File, maxSide = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't prepare pictures.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
  if (!blob) throw new Error("This browser couldn't prepare that picture.");
  return blob;
}

type LoadState<T> = { status: "loading" } | { status: "error"; error: string } | { status: "ready"; data: T };

/** Loads something from the admin API on mount and lets the screen refresh or edit it in place. */
export function useAdminResource<T>(load: () => Promise<ApiResult<T>>) {
  const [state, setState] = useState<LoadState<T>>({ status: "loading" });
  const reload = useCallback(async () => {
    const res = await load();
    setState(res.ok ? { status: "ready", data: res.data } : { status: "error", error: res.error });
  }, [load]);
  useEffect(() => {
    let alive = true;
    void load().then((res) => {
      if (alive) setState(res.ok ? { status: "ready", data: res.data } : { status: "error", error: res.error });
    });
    return () => {
      alive = false;
    };
  }, [load]);
  const mutate = useCallback((fn: (data: T) => T) => setState((s) => (s.status === "ready" ? { status: "ready", data: fn(s.data) } : s)), []);
  return { state, reload, mutate };
}
