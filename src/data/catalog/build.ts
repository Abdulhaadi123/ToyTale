import type { CardShape } from "@/data/toys";
import type { ArtKind } from "@/components/product/art/kinds";
import { mixHex } from "@/lib/color";
import { COLLECTIONS } from "./collections";
import { CATEGORY_BY_ID } from "./categories";
import { DEFS_A } from "./defs-a";
import { DEFS_B } from "./defs-b";
import { DEFS_C } from "./defs-c";
import { DEFS_D } from "./defs-d";
import { HERO_DEFS } from "./defs-hero";
import { BRANDS, PAL, SKILLS, ageBandsFor, formatAge } from "./taxonomy";
import type { ProductDef, ProductDetail, ProductMedia, ProductSummary, Spec } from "./types";

/** Catalog dates are measured from here so builds are repeatable. */
const EPOCH = Date.UTC(2026, 11, 1);
const DAY = 86_400_000;
const PAPER = "#fbf7ee";

/** Small deterministic hash so demo numbers (ratings, stock…) are stable between builds. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}
const frac = (n: number) => n - Math.floor(n);

const kebab = (s: string) =>
  s.toLowerCase().replace(/&/g, " and ").replace(/['"’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const ART_SHAPE: Partial<Record<ArtKind, CardShape>> = {
  rings: "pill", rattle: "pill", mobile: "arch", playgym: "arch", dollhouse: "arch", easel: "arch", bridge: "arch",
  windmill: "pill", telescope: "pill", robot: "pill", plush: "circle", ball: "circle", clock: "circle", faces: "circle",
  sensoryballs: "circle", bubbles: "circle", ukulele: "pill", kite: "pill", doll: "pill", crayons: "arch", microscope: "arch",
  plant: "pill", figures: "blob", dino: "blob", farm: "blob", train: "ticket", piano: "ticket", boardgame: "ticket",
  chess: "ticket", gears: "squircle", fidget: "squircle", kitbox: "ticket", giftbox: "arch", xylophone: "ticket", rc: "ticket",
  boat: "ticket", digger: "ticket", castle: "arch", balancebike: "ticket", scooter: "ticket", wagon: "ticket",
};

const DEFS: ProductDef[] = [...HERO_DEFS, ...DEFS_A, ...DEFS_B, ...DEFS_C, ...DEFS_D];

function summarise(d: ProductDef): ProductSummary {
  const h = hash(d.id);
  const palette = typeof d.pal === "string" ? PAL[d.pal] : (d.pal ?? PAL.sunrise);
  const media: ProductMedia = d.photo
    ? { kind: "photo", src: d.photo.src, focus: d.photo.focus, svg: d.photo.svg }
    : { kind: "art", art: d.art ?? "blocks", palette, label: d.label };
  const days = d.days ?? 20 + Math.floor(frac(h * 5.3) * 340);
  const pop = d.pop ?? 20 + Math.floor(frac(h * 3.1) * 60);
  const [ageMin, ageMax] = d.age;
  const sale = d.sale && d.sale < d.price ? d.sale : undefined;
  return {
    id: d.id,
    slug: d.slug ?? kebab(d.name),
    name: d.name,
    tagline: d.tag,
    brand: d.brand,
    categories: d.cats,
    ageMin,
    ageMax,
    ageLabel: formatAge(ageMin, ageMax),
    ageBands: ageBandsFor(ageMin, ageMax),
    price: d.price,
    salePrice: sale,
    stock: d.stock ?? 6 + Math.floor(frac(h * 9.1) * 50),
    rating: d.rating ?? Math.round((4.3 + frac(h * 1.3) * 0.6) * 10) / 10,
    reviewCount: d.reviews ?? 12 + Math.floor(frac(h * 7.7) * 170),
    popularity: pop,
    createdAt: new Date(EPOCH - days * DAY).toISOString().slice(0, 10),
    skills: d.skills,
    purposes: d.purposes,
    isNew: days <= 45,
    isBestseller: pop >= 85,
    isTrending: d.trending === true,
    hasStory: d.hasStory === true,
    tint: d.tint ?? mixHex(palette.a, PAPER, 0.74),
    accent: d.accent ?? palette.a,
    shape: d.shape ?? (d.art ? ART_SHAPE[d.art] : undefined) ?? "squircle",
    media,
    variants: d.variants,
    collections: COLLECTIONS.filter((c) => c.productIds.includes(d.id)).map((c) => c.id),
  };
}

export const PRODUCTS: ProductSummary[] = DEFS.map(summarise);
export const PRODUCT_BY_ID: Record<string, ProductSummary> = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
export const PRODUCT_BY_SLUG: Record<string, ProductSummary> = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]));

function careFor(d: ProductDef): string {
  const m = `${d.mat} ${d.power ?? ""}`.toLowerCase();
  if (d.power) return "Keep dry. Take the batteries out if the toy will not be used for a while. Adult supervision is recommended.";
  if (/wood|beech|plywood/.test(m)) return "Wipe with a dry or lightly damp cloth and dry straight away. Keep away from standing water and strong heat.";
  if (/plush|cotton|fabric|polyester/.test(m)) return "Spot clean with a damp cloth and air dry.";
  if (/card|paper/.test(m)) return "Keep dry and store flat.";
  return "Wipe clean with a damp cloth.";
}

const skillLabel = (id: string) => SKILLS.find((s) => s.id === id)?.label.toLowerCase() ?? id;

export function toDetail(d: ProductDef, index: number): ProductDetail {
  const s = PRODUCT_BY_ID[d.id];
  const specs: Spec[] = [
    { label: "Brand", value: brandName(d.brand) },
    { label: "Age", value: s.ageLabel },
    { label: "Material", value: d.mat },
  ];
  if (d.pcs) specs.push({ label: "Pieces", value: d.pcs });
  if (d.dims) specs.push({ label: "Dimensions", value: d.dims });
  if (d.weight) specs.push({ label: "Weight", value: d.weight });
  specs.push({ label: "Batteries / power", value: d.power ?? "None needed" });
  specs.push({ label: "SKU", value: `TT-${1001 + index}` });
  const highlights = [
    `For ages ${s.ageLabel}`,
    `Supports ${d.skills.slice(0, 3).map(skillLabel).join(", ")}`,
    d.pcs ? `${d.pcs}` : `Made of ${d.mat.toLowerCase()}`,
    d.power ? "Needs batteries or charging" : "No batteries needed",
  ];
  return { ...s, sku: `TT-${1001 + index}`, description: d.desc, highlights, box: d.box, specs, care: careFor(d) };
}

const brandName = (id: string) => BRANDS.find((b) => b.id === id)?.name ?? id;

/** Full product page content. Server pages and the admin call this; client bundles do not need it. */
export function getProductDetail(slug: string): ProductDetail | undefined {
  const i = DEFS.findIndex((d) => (d.slug ?? kebab(d.name)) === slug);
  return i < 0 ? undefined : toDetail(DEFS[i], i);
}

export function getAllDetails(): ProductDetail[] {
  return DEFS.map(toDetail);
}

/** Dev-time sanity checks: no duplicate slugs, valid categories, valid collection ids. Returns problems. */
export function validateCatalog(): string[] {
  const problems: string[] = [];
  const slugs = new Set<string>();
  for (const p of PRODUCTS) {
    if (slugs.has(p.slug)) problems.push(`duplicate slug ${p.slug}`);
    slugs.add(p.slug);
    for (const c of p.categories) if (!CATEGORY_BY_ID[c]) problems.push(`${p.id}: unknown category ${c}`);
  }
  for (const col of COLLECTIONS) for (const id of col.productIds) if (!PRODUCT_BY_ID[id]) problems.push(`collection ${col.id}: unknown product ${id}`);
  for (const cat of Object.keys(CATEGORY_BY_ID)) {
    const n = PRODUCTS.filter((p) => p.categories.includes(cat as never)).length;
    if (n < 6) problems.push(`category ${cat} has only ${n} products`);
  }
  return problems;
}
