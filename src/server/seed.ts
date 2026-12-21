import "server-only";
import { COUPONS } from "@/data/coupons";
import { PRODUCTS, SEED_DEFS } from "@/data/catalog/build";
import { defToDoc } from "@/data/catalog/doc";
import { DEFAULT_SETTINGS } from "@/data/settings";
import { TOY_CATALOG } from "@/data/toys";
import { seedStarterCategories } from "./categories";
import { seedStarterCollections } from "./collections";
import { seedStarterContent } from "./content";
import { db } from "./firebase/admin";

export interface ImportOptions {
  /** keep the demo ratings and review counts (clearly sample content); off = new products start with no ratings */
  samples: boolean;
  /** replace products that already exist with the starter version (this throws away edits made in the admin) */
  overwrite: boolean;
  /**
   * Which starter toys to copy. "all" (the default) is the whole starter catalogue. "story" is a clean start for a real
   * shop: only the six toys the site's story pages are built around (they have to exist), no sample coupons and no
   * made-up star ratings, so nothing in the database is sample content except those six toys' wording and prices,
   * which the owner then edits.
   */
  toys?: "all" | "story";
}

export interface ImportResult {
  products: { created: number; skipped: number; replaced: number };
  coupons: { created: number; skipped: number };
  settingsCreated: boolean;
}

const CHUNK = 400;

/**
 * Copies the starter data into Firestore: the 20 categories, the collections and the page wording (each once), the 97 products, the sample coupons and the default store settings. Safe to
 * run again: anything already there is left alone unless `overwrite` is on, so it never undoes the admin's edits.
 */
export async function importStarterData(opts: ImportOptions, by = "import"): Promise<ImportResult> {
  const firestore = db();
  const now = new Date().toISOString();
  const result: ImportResult = { products: { created: 0, skipped: 0, replaced: 0 }, coupons: { created: 0, skipped: 0 }, settingsCreated: false };

  const cleanStart = opts.toys === "story";
  // a clean start never carries the made-up star ratings
  const samples = cleanStart ? false : opts.samples;
  const storyIds = new Set<string>(TOY_CATALOG.map((t) => t.id));
  // each toy keeps its place in the starter list, so its product code (SKU) is the same whichever way it was imported
  const chosen = SEED_DEFS.map((def, index) => ({ def, index })).filter(({ def }) => !cleanStart || storyIds.has(def.id));

  // categories: the starter list goes into Firestore once, which is where the shop reads them from
  await seedStarterCategories();
  await seedStarterCollections();
  await seedStarterContent();

  // products
  const refs = chosen.map(({ def }) => firestore.collection("products").doc(def.id));
  const existing = new Set<string>();
  for (let i = 0; i < refs.length; i += CHUNK) {
    const snaps = await firestore.getAll(...refs.slice(i, i + CHUNK));
    snaps.forEach((s) => s.exists && existing.add(s.id));
  }
  for (let i = 0; i < chosen.length; i += CHUNK) {
    const batch = firestore.batch();
    chosen.slice(i, i + CHUNK).forEach(({ def, index }, k) => {
      const had = existing.has(def.id);
      if (had && !opts.overwrite) {
        result.products.skipped += 1;
        return;
      }
      batch.set(refs[i + k], defToDoc(def, PRODUCTS[index], index, { samples, now }));
      if (had) result.products.replaced += 1;
      else result.products.created += 1;
    });
    await batch.commit();
  }

  // coupons (only the ones that are live; the "ended" sample is just for the demo). A clean start brings none: they are sample offers.
  for (const coupon of cleanStart ? [] : COUPONS.filter((c) => c.active)) {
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
    await settingsRef.set({ ...DEFAULT_SETTINGS, sampleContent: samples });
    result.settingsCreated = true;
  }

  await firestore.collection("meta").doc("import").set({ importedAt: now, by, samples, toys: cleanStart ? "story" : "all", overwrite: opts.overwrite, ...result });
  return result;
}
