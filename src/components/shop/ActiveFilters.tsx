"use client";

import { X } from "lucide-react";
import { AGE_BANDS, BRANDS, PURPOSES, SKILLS } from "@/data/catalog";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { formatPKR } from "@/lib/format";
import { activeFilterCount, type ShopFilters } from "@/lib/commerce/filters";

/** The filters that are on, as removable chips. */
export function ActiveFilters({ filters, onChange, onClear }: { filters: ShopFilters; onChange: (next: Partial<ShopFilters>) => void; onClear: () => void }) {
  const { categories } = useCatalog();
  const chips: { key: string; label: string; remove: () => void }[] = [];
  for (const c of filters.cats) chips.push({ key: `c-${c}`, label: categories.find((x) => x.id === c)?.name ?? c, remove: () => onChange({ cats: filters.cats.filter((x) => x !== c) }) });
  for (const a of filters.ages) chips.push({ key: `a-${a}`, label: `Ages ${AGE_BANDS.find((x) => x.id === a)?.short ?? a}`, remove: () => onChange({ ages: filters.ages.filter((x) => x !== a) }) });
  for (const b of filters.brands) chips.push({ key: `b-${b}`, label: BRANDS.find((x) => x.id === b)?.name ?? b, remove: () => onChange({ brands: filters.brands.filter((x) => x !== b) }) });
  for (const p of filters.purposes) chips.push({ key: `p-${p}`, label: PURPOSES.find((x) => x.id === p)?.label ?? p, remove: () => onChange({ purposes: filters.purposes.filter((x) => x !== p) }) });
  for (const s of filters.skills) chips.push({ key: `s-${s}`, label: SKILLS.find((x) => x.id === s)?.label ?? s, remove: () => onChange({ skills: filters.skills.filter((x) => x !== s) }) });
  if (filters.priceMin !== undefined || filters.priceMax !== undefined) {
    const label = filters.priceMin !== undefined && filters.priceMax !== undefined ? `${formatPKR(filters.priceMin)} – ${formatPKR(filters.priceMax)}` : filters.priceMin !== undefined ? `From ${formatPKR(filters.priceMin)}` : `Up to ${formatPKR(filters.priceMax ?? 0)}`;
    chips.push({ key: "price", label, remove: () => onChange({ priceMin: undefined, priceMax: undefined }) });
  }
  if (filters.inStock) chips.push({ key: "stock", label: "In stock", remove: () => onChange({ inStock: false }) });
  if (filters.onSale) chips.push({ key: "sale", label: "On sale", remove: () => onChange({ onSale: false }) });
  if (filters.minRating) chips.push({ key: "rating", label: `${filters.minRating}★ & up`, remove: () => onChange({ minRating: undefined }) });
  if (filters.q) chips.push({ key: "q", label: `“${filters.q}”`, remove: () => onChange({ q: "" }) });
  if (!chips.length || activeFilterCount(filters) + (filters.q ? 1 : 0) === 0) return null;

  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((c) => (
        <li key={c.key}>
          <button type="button" onClick={c.remove} className="group inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-2 font-display text-[0.8rem] font-bold text-bone transition-colors hover:bg-clay-deep" aria-label={`Remove filter: ${c.label}`}>
            {c.label}
            <X className="h-3.5 w-3.5 opacity-70 group-hover:opacity-100" />
          </button>
        </li>
      ))}
      <li>
        <button type="button" onClick={onClear} className="px-2 py-2 font-display text-sm font-bold underline underline-offset-4">
          Clear all
        </button>
      </li>
    </ul>
  );
}
