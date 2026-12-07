import {
  AGE_BANDS, BRANDS, PRICE_BUCKETS, PURPOSES, SKILLS, CATEGORIES,
  type AgeBandId, type BrandId, type CategoryId, type ProductSummary, type PurposeId, type SkillId,
} from "@/data/catalog";

export const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "popular", label: "Most popular" },
  { id: "newest", label: "Newest first" },
  { id: "rating", label: "Top rated" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "discount", label: "Biggest discount" },
] as const;
export type SortId = (typeof SORTS)[number]["id"];

export interface ShopFilters {
  q: string;
  cats: CategoryId[];
  ages: AgeBandId[];
  brands: BrandId[];
  skills: SkillId[];
  purposes: PurposeId[];
  priceMin?: number;
  priceMax?: number;
  inStock: boolean;
  onSale: boolean;
  minRating?: number;
  sort: SortId;
}

export const EMPTY_FILTERS: ShopFilters = {
  q: "", cats: [], ages: [], brands: [], skills: [], purposes: [], inStock: false, onSale: false, sort: "featured",
};

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);
const num = (v: string | null) => {
  if (v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

const valid = <T extends string>(values: string[], allowed: readonly T[]): T[] =>
  values.filter((v): v is T => (allowed as readonly string[]).includes(v));

export function parseFilters(sp: { get(name: string): string | null }): ShopFilters {
  const sort = sp.get("sort") as SortId | null;
  return {
    q: (sp.get("q") ?? "").slice(0, 80),
    cats: valid(list(sp.get("cat")), CATEGORIES.map((c) => c.id)),
    ages: valid(list(sp.get("age")), AGE_BANDS.map((a) => a.id)),
    brands: valid(list(sp.get("brand")), BRANDS.map((b) => b.id)),
    skills: valid(list(sp.get("skill")), SKILLS.map((s) => s.id)),
    purposes: valid(list(sp.get("purpose")), PURPOSES.map((p) => p.id)),
    priceMin: num(sp.get("min")),
    priceMax: num(sp.get("max")),
    inStock: sp.get("stock") === "1",
    onSale: sp.get("sale") === "1",
    minRating: num(sp.get("rating")),
    sort: SORTS.some((s) => s.id === sort) ? (sort as SortId) : "featured",
  };
}

export function serializeFilters(f: ShopFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.cats.length) p.set("cat", f.cats.join(","));
  if (f.ages.length) p.set("age", f.ages.join(","));
  if (f.brands.length) p.set("brand", f.brands.join(","));
  if (f.skills.length) p.set("skill", f.skills.join(","));
  if (f.purposes.length) p.set("purpose", f.purposes.join(","));
  if (f.priceMin !== undefined) p.set("min", String(f.priceMin));
  if (f.priceMax !== undefined) p.set("max", String(f.priceMax));
  if (f.inStock) p.set("stock", "1");
  if (f.onSale) p.set("sale", "1");
  if (f.minRating) p.set("rating", String(f.minRating));
  if (f.sort !== "featured") p.set("sort", f.sort);
  return p.toString();
}

export const effectivePrice = (p: ProductSummary) => p.salePrice ?? p.price;

type FacetKey = "cats" | "ages" | "brands" | "skills" | "purposes" | "price" | "rating" | "inStock" | "onSale";

function matches(p: ProductSummary, f: ShopFilters, skip?: FacetKey): boolean {
  if (f.q) {
    const hay = `${p.name} ${p.tagline} ${p.brand}`.toLowerCase();
    if (!f.q.toLowerCase().split(/\s+/).every((t) => hay.includes(t))) return false;
  }
  if (skip !== "cats" && f.cats.length && !f.cats.some((c) => p.categories.includes(c))) return false;
  if (skip !== "ages" && f.ages.length && !f.ages.some((a) => p.ageBands.includes(a))) return false;
  if (skip !== "brands" && f.brands.length && !f.brands.includes(p.brand)) return false;
  if (skip !== "skills" && f.skills.length && !f.skills.some((s) => p.skills.includes(s))) return false;
  if (skip !== "purposes" && f.purposes.length && !f.purposes.some((s) => p.purposes.includes(s))) return false;
  if (skip !== "price") {
    const price = effectivePrice(p);
    if (f.priceMin !== undefined && price < f.priceMin) return false;
    if (f.priceMax !== undefined && price > f.priceMax) return false;
  }
  if (skip !== "rating" && f.minRating && p.rating < f.minRating) return false;
  if (skip !== "inStock" && f.inStock && p.stock <= 0) return false;
  if (skip !== "onSale" && f.onSale && !p.salePrice) return false;
  return true;
}

export function sortProducts(products: ProductSummary[], sort: SortId): ProductSummary[] {
  const out = [...products];
  const pct = (p: ProductSummary) => (p.salePrice ? (p.price - p.salePrice) / p.price : 0);
  switch (sort) {
    case "popular": return out.sort((a, b) => b.popularity - a.popularity);
    case "newest": return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case "rating": return out.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    case "price-asc": return out.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    case "price-desc": return out.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    case "discount": return out.sort((a, b) => pct(b) - pct(a) || b.popularity - a.popularity);
    default:
      // "featured": best sellers and new toys first, then by popularity; sold-out items last
      return out.sort((a, b) => {
        const score = (p: ProductSummary) =>
          p.popularity + (p.isBestseller ? 20 : 0) + (p.isNew ? 10 : 0) + (p.isTrending ? 8 : 0) - (p.stock <= 0 ? 200 : 0);
        return score(b) - score(a);
      });
  }
}

export function filterProducts(products: ProductSummary[], f: ShopFilters): ProductSummary[] {
  return products.filter((p) => matches(p, f));
}

export function applyFilters(products: ProductSummary[], f: ShopFilters): ProductSummary[] {
  return sortProducts(filterProducts(products, f), f.sort);
}

/** Counts for each filter option, ignoring that facet's own selection so options stay clickable. */
export function facetCounts(products: ProductSummary[], f: ShopFilters) {
  const count = (skip: FacetKey, test: (p: ProductSummary) => boolean) =>
    products.filter((p) => matches(p, f, skip) && test(p)).length;
  return {
    cats: Object.fromEntries(CATEGORIES.map((c) => [c.id, count("cats", (p) => p.categories.includes(c.id))])) as Record<CategoryId, number>,
    ages: Object.fromEntries(AGE_BANDS.map((a) => [a.id, count("ages", (p) => p.ageBands.includes(a.id))])) as Record<AgeBandId, number>,
    brands: Object.fromEntries(BRANDS.map((b) => [b.id, count("brands", (p) => p.brand === b.id)])) as Record<BrandId, number>,
    skills: Object.fromEntries(SKILLS.map((s) => [s.id, count("skills", (p) => p.skills.includes(s.id))])) as Record<SkillId, number>,
    purposes: Object.fromEntries(PURPOSES.map((s) => [s.id, count("purposes", (p) => p.purposes.includes(s.id))])) as Record<PurposeId, number>,
    price: Object.fromEntries(PRICE_BUCKETS.map((b) => [b.id, count("price", (p) => effectivePrice(p) >= b.min && effectivePrice(p) <= b.max)])),
    inStock: count("inStock", (p) => p.stock > 0),
    onSale: count("onSale", (p) => !!p.salePrice),
  };
}

export function activeFilterCount(f: ShopFilters): number {
  return (
    f.cats.length + f.ages.length + f.brands.length + f.skills.length + f.purposes.length +
    (f.priceMin !== undefined || f.priceMax !== undefined ? 1 : 0) +
    (f.inStock ? 1 : 0) + (f.onSale ? 1 : 0) + (f.minRating ? 1 : 0)
  );
}
