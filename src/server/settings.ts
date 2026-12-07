import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import * as z from "zod";
import { DEFAULT_SETTINGS, mergeSettings, type StoreSettings } from "@/data/settings";
import { CACHE_SECONDS } from "./cache";
import { db } from "./firebase/admin";
import { isBackendConfigured } from "./firebase/config";

export const SETTINGS_TAG = "settings";

const readSettings = unstable_cache(
  async (): Promise<StoreSettings> => {
    const snap = await db().collection("settings").doc("store").get();
    // A live shop that has not saved its settings yet starts from the defaults but never from the demo's made-up
    // ratings, reviews and testimonials: those only exist when the importer was asked to keep them (it writes the flag).
    return mergeSettings(snap.exists ? (snap.data() as Partial<StoreSettings>) : { sampleContent: false });
  },
  ["store-settings-v1"],
  { tags: [SETTINGS_TAG], revalidate: CACHE_SECONDS }
);

/**
 * The shop's settings: Firestore when it is on, the built-in defaults otherwise (the demo). A failed read is thrown, not
 * replaced by the defaults: they switch the demo's sample reviews and testimonials on, which a live shop must never show.
 */
export async function getSettings(): Promise<StoreSettings> {
  if (!isBackendConfigured()) return DEFAULT_SETTINGS;
  return readSettings();
}

const money = z.number().int().min(0).max(1_000_000);
const text = (max: number) => z.string().trim().max(max);
const socialUrl = text(200).refine((v) => v === "" || /^https:\/\/[^\s]+\.[^\s]+$/i.test(v), "Paste the full address of the page, starting with https://");

export const settingsSchema = z.object({
  name: text(60).min(2),
  email: z.string().trim().toLowerCase().max(160).pipe(z.email("Enter a valid email address.")),
  whatsappNumber: z.string().trim().regex(/^\d{10,15}$/, "Digits only, with the country code (for example 923001234567).").or(z.literal("")),
  hours: text(80).min(2),
  freeShippingThreshold: money,
  returnWindowDays: z.number().int().min(0).max(90),
  bank: z.object({ bankName: text(80), accountTitle: text(80), accountNumber: text(60), iban: text(60) }),
  delivery: z
    .array(
      z.object({
        id: z.enum(["standard", "express"]),
        label: text(60).min(2),
        eta: text(60).min(2),
        fee: money,
        freeOver: money.optional(),
        note: text(80).optional(),
      })
    )
    .min(1)
    .max(2),
  expressCities: z.array(text(60).min(2)).max(60),
  social: z.object({ instagram: socialUrl, facebook: socialUrl, tiktok: socialUrl, youtube: socialUrl, pinterest: socialUrl }),
  hiddenCategories: z.array(z.string().max(60)).max(60),
  sampleContent: z.boolean(),
  policiesReviewed: z.boolean(),
});
export const settingsPatchSchema = settingsSchema.partial().refine((v) => Object.keys(v).length > 0, "Nothing to change.");

/** Change some settings and keep the rest as they are. */
export async function saveSettings(change: Partial<StoreSettings>): Promise<StoreSettings> {
  const snap = await db().collection("settings").doc("store").get();
  const clean = mergeSettings({ ...(snap.exists ? (snap.data() as Partial<StoreSettings>) : {}), ...change });
  // the free-delivery limit shown in the shop is always the one standard delivery uses (0 switches the offer off)
  const delivery = clean.delivery.map((d) => {
    if (d.id !== "standard") return d;
    const { freeOver: _old, ...rest } = d;
    void _old;
    return clean.freeShippingThreshold > 0 ? { ...rest, freeOver: clean.freeShippingThreshold } : rest;
  });
  const next = { ...clean, delivery };
  await db().collection("settings").doc("store").set(next);
  revalidateTag(SETTINGS_TAG, { expire: 0 });
  return next;
}
