import { PRODUCTS, type ProductSummary } from "@/data/catalog";

/** Products that go with this one: same category first, then same age band, best sellers first. */
export function relatedProducts(product: ProductSummary, limit = 8, pool: ProductSummary[] = PRODUCTS): ProductSummary[] {
  const score = (p: ProductSummary) => {
    if (p.id === product.id) return -1;
    let s = p.popularity / 100;
    if (p.categories[0] === product.categories[0]) s += 4;
    s += p.categories.filter((c) => product.categories.includes(c)).length * 1.2;
    s += p.ageBands.filter((a) => product.ageBands.includes(a)).length * 0.8;
    s += p.skills.filter((k) => product.skills.includes(k)).length * 0.5;
    if (p.stock <= 0) s -= 5;
    return s;
  };
  return pool
    .map((p) => ({ p, s: score(p) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.p);
}

/** A rating distribution (counts of 5, 4, 3, 2, 1 stars) that is consistent with the average. */
export function ratingDistribution(avg: number, total: number): number[] {
  const weights = [5, 4, 3, 2, 1].map((s) => Math.exp(-Math.pow(s - (avg + 0.3), 2) / 0.8));
  const sum = weights.reduce((a, b) => a + b, 0);
  const counts = weights.map((w) => Math.round((w / sum) * total));
  counts[0] += total - counts.reduce((a, b) => a + b, 0);
  return counts;
}
