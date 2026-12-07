import "server-only";
import { unstable_cache } from "next/cache";
import * as z from "zod";
import { COUPONS, type Coupon } from "@/data/coupons";
import { CACHE_SECONDS } from "./cache";
import { CATEGORY_ID, assertKnownCategories } from "./categories";
import { db } from "./firebase/admin";
import { isBackendConfigured } from "./firebase/config";
import { ApiError } from "./http";

/** A coupon as it is stored in Firestore (`coupons/{CODE}`): the public rules plus its usage limit and count. */
export interface CouponDoc extends Coupon {
  /** how many times in total it may be used (unlimited when missing) */
  usageLimit?: number;
  usageCount: number;
  /** last day it works, YYYY-MM-DD (valid through the end of that day) */
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
}

const coupons = () => db().collection("coupons");

/** Codes are typed in any case, with stray spaces: they are stored and compared as upper case. */
export const normaliseCode = (raw: string): string => raw.trim().toUpperCase();
const CODE = /^[A-Z0-9_-]{3,24}$/;

const today = () => new Date().toISOString().slice(0, 10);

/** Why a coupon cannot be used right now, or null when it can. */
export function couponProblem(doc: CouponDoc, now = today()): string | null {
  if (!doc.active) return "That code has ended.";
  if (doc.expiresAt && doc.expiresAt < now) return "That code has ended.";
  if (doc.usageLimit !== undefined && doc.usageCount >= doc.usageLimit) return "That code has been used up.";
  return null;
}

/** What a shopper's browser may know about a coupon (never how often it was used). */
export function publicCoupon(doc: CouponDoc): Coupon {
  const { code, label, type, value, minSubtotal, maxDiscount, categories, active } = doc;
  return { code, label, type, value, minSubtotal, ...(maxDiscount ? { maxDiscount } : {}), ...(categories?.length ? { categories } : {}), active };
}

export async function getCouponDoc(code: string): Promise<CouponDoc | null> {
  const key = normaliseCode(code);
  if (!CODE.test(key)) return null;
  const snap = await coupons().doc(key).get();
  return snap.exists ? (snap.data() as CouponDoc) : null;
}

/** The coupon a shopper typed, if it can be used. Every failure is the same friendly message, so codes can't be probed. */
export async function checkCoupon(code: string): Promise<Coupon> {
  const doc = await getCouponDoc(code);
  if (!doc) throw new ApiError(404, "not-found", "That code is not valid.");
  const problem = couponProblem(doc);
  if (problem) throw new ApiError(410, "coupon-unavailable", problem);
  return publicCoupon(doc);
}

/* --------------------------------------------- the offers the home page advertises */

export const ADVERTISED = ["WELCOME10", "STEM15"] as const;
export type AdvertisedCode = (typeof ADVERTISED)[number];

const readAdvertised = unstable_cache(
  async (): Promise<Coupon[]> => {
    const snaps = await db().getAll(...ADVERTISED.map((code) => coupons().doc(code)));
    return snaps.filter((s) => s.exists).map((s) => s.data() as CouponDoc).filter((d) => !couponProblem(d)).map(publicCoupon);
  },
  ["advertised-coupons-v1"],
  { tags: ["coupons"], revalidate: CACHE_SECONDS }
);

/**
 * The home page's offer cards (WELCOME10 and STEM15) that can really be used right now, with the rules the shop owner
 * has set, so a page never advertises a code that was switched off, has ended or changed. The demo shows both.
 */
export async function advertisedCoupons(): Promise<Partial<Record<AdvertisedCode, Coupon>>> {
  // Only the demo falls back to the sample offers. A live shop advertises what its database says; a failed read is
  // thrown (the platform keeps the last good page) rather than advertising codes that may not exist.
  const list = isBackendConfigured() ? await readAdvertised() : COUPONS.filter((c) => c.active && (ADVERTISED as readonly string[]).includes(c.code));
  return Object.fromEntries(list.map((c) => [c.code, c])) as Partial<Record<AdvertisedCode, Coupon>>;
}

/* ---------------------------------------------------------------- admin */

const int = (min: number, max: number) => z.number().int().min(min).max(max);

const base = z.object({
  label: z.string().trim().min(3, "Describe the coupon in a few words.").max(120),
  type: z.enum(["percent", "fixed", "free-shipping"]),
  value: int(0, 1_000_000),
  minSubtotal: int(0, 10_000_000),
  maxDiscount: int(1, 10_000_000).nullish(),
  categories: z.array(z.string().regex(CATEGORY_ID).max(40)).max(40).nullish(),
  active: z.boolean(),
  usageLimit: int(1, 1_000_000).nullish(),
  expiresAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-31.")
    .refine((d) => !Number.isNaN(Date.parse(d)), "That date doesn't exist.")
    .nullish(),
});

const valueRule = (v: { type?: string; value?: number }) => (v.type === "percent" ? (v.value ?? 0) >= 1 && (v.value ?? 0) <= 100 : v.type === "fixed" ? (v.value ?? 0) >= 1 : true);
const valueMessage = { message: "A percentage must be between 1 and 100, and an amount off must be at least 1.", path: ["value"] };

export const couponInputSchema = base
  .extend({ code: z.string().trim().transform(normaliseCode).pipe(z.string().regex(CODE, "Use 3 to 24 letters, numbers, dashes or underscores.")) })
  .refine(valueRule, valueMessage);
export type CouponInput = z.infer<typeof couponInputSchema>;

export const couponPatchSchema = base
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to change.")
  .refine(valueRule, valueMessage);
export type CouponPatch = z.infer<typeof couponPatchSchema>;

export async function listCoupons(): Promise<CouponDoc[]> {
  const snap = await coupons().get();
  return snap.docs.map((d) => d.data() as CouponDoc).sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : a.code.localeCompare(b.code)));
}

function clean(input: Partial<CouponInput>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) if (v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0 && k === "categories")) out[k] = v;
  return out;
}

export async function createCoupon(input: CouponInput): Promise<CouponDoc> {
  if (input.categories?.length) await assertKnownCategories(input.categories, "categories");
  const ref = coupons().doc(input.code);
  const now = new Date().toISOString();
  const doc = { ...clean(input), usageCount: 0, createdAt: now, updatedAt: now } as unknown as CouponDoc;
  try {
    await ref.create(doc);
  } catch (e) {
    if ((e as { code?: number }).code === 6) throw new ApiError(409, "exists", "There is already a coupon with that code.", { code: "There is already a coupon with that code." });
    throw e;
  }
  return doc;
}

export async function updateCoupon(code: string, patch: CouponPatch): Promise<CouponDoc> {
  if (patch.categories?.length) await assertKnownCategories(patch.categories, "categories");
  const ref = coupons().doc(normaliseCode(code));
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, "not-found", "That coupon no longer exists.");
  const existing = snap.data() as CouponDoc;
  const merged = { ...existing, ...patch } as Record<string, unknown>;
  // an explicit null clears an optional rule
  for (const k of ["maxDiscount", "categories", "usageLimit", "expiresAt"] as const) if (patch[k] === null || (k === "categories" && Array.isArray(patch[k]) && patch[k]?.length === 0)) delete merged[k];
  const next = { ...merged, updatedAt: new Date().toISOString() } as unknown as CouponDoc;
  if (!valueRule(next)) throw new ApiError(422, "invalid", valueMessage.message, { value: valueMessage.message });
  await ref.set(next);
  return next;
}

export async function deleteCoupon(code: string): Promise<void> {
  const ref = coupons().doc(normaliseCode(code));
  if (!(await ref.get()).exists) throw new ApiError(404, "not-found", "That coupon no longer exists.");
  await ref.delete();
}

export { today as couponToday };
