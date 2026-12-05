import { BRANDS, DEFAULT_CATEGORIES, PURPOSES, SKILLS, type Category, type ProductSummary } from "@/data/catalog";

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

interface Indexed {
  p: ProductSummary;
  name: string;
  haystack: string;
}

let cache: { key: ProductSummary[]; cats: readonly Category[]; index: Indexed[] } | null = null;

function indexFor(products: ProductSummary[], categories: readonly Category[]): Indexed[] {
  if (cache && cache.key === products && cache.cats === categories) return cache.index;
  const brandName = (id: string) => BRANDS.find((b) => b.id === id)?.name ?? "";
  const index = products.map((p) => ({
    p,
    name: norm(p.name),
    haystack: norm(
      [
        p.name, p.tagline, brandName(p.brand),
        ...p.categories.map((c) => categories.find((x) => x.id === c)?.name ?? ""),
        ...p.skills.map((s) => SKILLS.find((x) => x.id === s)?.label ?? ""),
        ...p.purposes.map((s) => PURPOSES.find((x) => x.id === s)?.label ?? ""),
      ].join(" ")
    ),
  }));
  cache = { key: products, cats: categories, index };
  return index;
}

/** Ranked product search: name matches beat tagline/brand/category/skill matches. */
export function searchProducts(products: ProductSummary[], query: string, limit = 24, categories: readonly Category[] = DEFAULT_CATEGORIES): ProductSummary[] {
  const q = norm(query);
  if (!q) return [];
  const tokens = q.split(" ");
  const scored: { p: ProductSummary; s: number }[] = [];
  for (const { p, name, haystack } of indexFor(products, categories)) {
    let s = 0;
    if (name.startsWith(q)) s += 12;
    else if (name.includes(q)) s += 8;
    let all = true;
    for (const t of tokens) {
      if (name.split(" ").some((w) => w.startsWith(t))) s += 3;
      else if (haystack.includes(t)) s += 1;
      else all = false;
    }
    if (!all) continue;
    s += p.popularity / 100;
    scored.push({ p, s });
  }
  return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.p);
}

export function searchCategories(query: string, limit = 4, categories: readonly Category[] = DEFAULT_CATEGORIES): Category[] {
  const q = norm(query);
  if (!q) return [];
  return categories.filter((c) => norm(c.name).includes(q) || norm(c.blurb).includes(q)).slice(0, limit);
}
