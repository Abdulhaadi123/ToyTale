import "server-only";
import { COUPONS } from "@/data/coupons";
import { PRODUCTS, SEED_DEFS } from "@/data/catalog/build";
import { defToDoc } from "@/data/catalog/doc";
import { DEFAULT_SETTINGS } from "@/data/settings";
import { db } from "./firebase/admin";

export interface ImportOptions {
  /** keep the demo ratings and review counts (clearly sample content); off = new products start with no ratings */
  samples: boolean;
  /** replace products that already exist with the starter version (this throws away edits made in the admin) */
  overwrite: boolean;
}

export interface ImportResult {
  products: { created: number; skipped: number; replaced: number };
  coupons: { created: number; skipped: number };
  settingsCreated: boolean;
}

const CHUNK = 400;

/**
 * Copies the starter data into Firestore: the 97 products, the sample coupons and the default store settings. Safe to
 * run again: anything already there is left alone unless `overwrite` is on, so it never undoes the admin's edits.
 */
export async function importStarterData(opts: ImportOptions, by = "import"): Promise<ImportResult> {
  const firestore = db();
  const now = new Date().toISOString();
  const result: ImportResult = { products: { created: 0, skipped: 0, replaced: 0 }, coupons: { created: 0, skipped: 0 }, settingsCreated: false };

  // products
  const refs = SEED_DEFS.map((d) => firestore.collection("products").doc(d.id));
  const existing = new Set<string>();
  for (let i = 0; i < refs.length; i += CHUNK) {
    const snaps = await firestore.getAll(...refs.slice(i, i + CHUNK));
    snaps.forEach((s) => s.exists && existing.add(s.id));
  }
  for (let i = 0; i < SEED_DEFS.length; i += CHUNK) {
    const batch = firestore.batch();
    SEED_DEFS.slice(i, i + CHUNK).forEach((def, k) => {
      const index = i + k;
      const had = existing.has(def.id);
      if (had && !opts.overwrite) {
        result.products.skipped += 1;
        return;
      }
      batch.set(refs[index], defToDoc(def, PRODUCTS[index], index, { samples: opts.samples, now }));
      if (had) result.products.replaced += 1;
      else result.products.created += 1;
    });
    await batch.commit();
  }

  // coupons (only the ones that are live; the "ended" sample is just for the demo)
  for (const coupon of COUPONS.filter((c) => c.active)) {
    const ref = firestore.collection("coupons").doc(coupon.code);
    if ((await ref.get()).exists) {
      result.coupons.skipped += 1;
    } else {
      await ref.set({ ...coupon, createdAt: now, usageCount: 0 });
      result.coupons.created += 1;
    }
  }

  // settings
  const settingsRef = firestore.collection("settings").doc("store");
  if (!(await settingsRef.get()).exists) {
    // without the sample star ratings there is no sample content to take away later
    await settingsRef.set({ ...DEFAULT_SETTINGS, sampleContent: opts.samples });
    result.settingsCreated = true;
  }

  await firestore.collection("meta").doc("import").set({ importedAt: now, by, samples: opts.samples, overwrite: opts.overwrite, ...result });
  return result;
}
