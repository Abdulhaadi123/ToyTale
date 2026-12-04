"use client";

import { useState } from "react";
import { Check, ChevronDown, Star } from "lucide-react";
import { AGE_BANDS, BRANDS, PRICE_BUCKETS, PURPOSES, SKILLS, type CategoryId } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { activeFilterCount, type ShopFilters, type facetCounts } from "@/lib/commerce/filters";
import { useVisibleCategories } from "@/lib/commerce/useCategories";

type Counts = ReturnType<typeof facetCounts>;

function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-t border-ink/10 py-5 first:border-t-0 first:pt-0">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 text-left">
        <h3 className="font-display text-[0.98rem] font-extrabold">{title}</h3>
        <ChevronDown className={cn("h-4 w-4 text-ink-soft transition-transform duration-300", open && "rotate-180")} />
      </button>
      {open && <div className="mt-4">{children}</div>}
    </section>
  );
}

function Check1({ label, checked, count, onChange }: { label: string; checked: boolean; count?: number; onChange: () => void }) {
  const disabled = count === 0 && !checked;
  return (
    <label className={cn("group flex cursor-pointer items-center gap-3 rounded-xl px-1.5 py-1.5 text-[0.92rem] transition-colors hover:bg-ink/5", disabled && "cursor-not-allowed opacity-45")}>
      <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} className="peer sr-only" />
      <span
        aria-hidden="true"
        className="grid h-5 w-5 shrink-0 place-items-center rounded-md ring-2 ring-ink/25 transition-all peer-checked:bg-ink peer-checked:ring-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-clay [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"
      >
        <Check className="h-3.5 w-3.5 text-bone" strokeWidth={3.5} />
      </span>
      <span className="min-w-0 flex-1 leading-snug">{label}</span>
      {count !== undefined && <span className="text-xs tabular-nums text-ink-soft">{count}</span>}
    </label>
  );
}

const toggle = <T,>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** All the filters: category, age, price, brand, purpose, skill, availability and rating. */
export function FilterPanel({
  filters,
  counts,
  onChange,
  hideCategories,
  className,
}: {
  filters: ShopFilters;
  counts: Counts;
  onChange: (next: Partial<ShopFilters>) => void;
  hideCategories?: boolean;
  className?: string;
}) {
  const categories = useVisibleCategories();
  const [min, setMin] = useState(filters.priceMin?.toString() ?? "");
  const [max, setMax] = useState(filters.priceMax?.toString() ?? "");
  const priceKey = `${filters.priceMin ?? ""}-${filters.priceMax ?? ""}`;
  const [seen, setSeen] = useState(priceKey);
  if (seen !== priceKey) {
    // keep the two boxes in step when the range changes elsewhere (a chip, "clear all")
    setSeen(priceKey);
    setMin(filters.priceMin?.toString() ?? "");
    setMax(filters.priceMax?.toString() ?? "");
  }

  const applyRange = () => {
    const lo = min.trim() === "" ? undefined : Math.max(0, Number(min));
    const hi = max.trim() === "" ? undefined : Math.max(0, Number(max));
    onChange({ priceMin: Number.isFinite(lo) ? lo : undefined, priceMax: Number.isFinite(hi) ? hi : undefined });
  };

  return (
    <div className={className}>
      {!hideCategories && (
        <Section title="Category" defaultOpen>
          <div className="max-h-64 space-y-0.5 overflow-y-auto pr-1">
            {categories.map((c) => (
              <Check1 key={c.id} label={c.name} checked={filters.cats.includes(c.id as CategoryId)} count={counts.cats[c.id]} onChange={() => onChange({ cats: toggle(filters.cats, c.id) })} />
            ))}
          </div>
        </Section>
      )}

      <Section title="Age">
        <div className="space-y-0.5">
          {AGE_BANDS.map((a) => (
            <Check1 key={a.id} label={a.label} checked={filters.ages.includes(a.id)} count={counts.ages[a.id]} onChange={() => onChange({ ages: toggle(filters.ages, a.id) })} />
          ))}
        </div>
      </Section>

      <Section title="Price (PKR)">
        <div className="space-y-0.5">
          {PRICE_BUCKETS.map((b) => {
            const on = filters.priceMin === b.min && (filters.priceMax === b.max || (b.max > 999999 && filters.priceMax === undefined));
            return (
              <label key={b.id} className="group flex cursor-pointer items-center gap-3 rounded-xl px-1.5 py-1.5 text-[0.92rem] hover:bg-ink/5">
                <input
                  type="radio"
                  name="price-bucket"
                  checked={on}
                  onChange={() => onChange({ priceMin: b.min || undefined, priceMax: b.max > 999999 ? undefined : b.max })}
                  className="peer sr-only"
                />
                <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full ring-2 ring-ink/25 transition-all peer-checked:ring-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-clay peer-checked:[&>span]:scale-100">
                  <span className="h-2.5 w-2.5 scale-0 rounded-full bg-ink transition-transform" />
                </span>
                <span className="flex-1">{b.label}</span>
                <span className="text-xs tabular-nums text-ink-soft">{counts.price[b.id]}</span>
              </label>
            );
          })}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyRange();
          }}
          className="mt-4 flex items-center gap-2"
        >
          <label className="sr-only" htmlFor="price-min">Minimum price</label>
          <input id="price-min" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} onBlur={applyRange} placeholder="Min" className="h-11 w-full min-w-0 rounded-full bg-ink/6 px-4 text-sm outline-none focus:ring-2 focus:ring-clay" />
          <span aria-hidden="true" className="text-ink-soft">–</span>
          <label className="sr-only" htmlFor="price-max">Maximum price</label>
          <input id="price-max" inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} onBlur={applyRange} placeholder="Max" className="h-11 w-full min-w-0 rounded-full bg-ink/6 px-4 text-sm outline-none focus:ring-2 focus:ring-clay" />
        </form>
        {(filters.priceMin !== undefined || filters.priceMax !== undefined) && (
          <button type="button" onClick={() => onChange({ priceMin: undefined, priceMax: undefined })} className="mt-3 text-sm font-bold underline underline-offset-4">
            Clear price
          </button>
        )}
      </Section>

      <Section title="Brand" defaultOpen={filters.brands.length > 0}>
        <div className="max-h-64 space-y-0.5 overflow-y-auto pr-1">
          {BRANDS.map((b) => (
            <Check1 key={b.id} label={b.name} checked={filters.brands.includes(b.id)} count={counts.brands[b.id]} onChange={() => onChange({ brands: toggle(filters.brands, b.id) })} />
          ))}
        </div>
      </Section>

      <Section title="Educational purpose" defaultOpen={filters.purposes.length > 0}>
        <div className="space-y-0.5">
          {PURPOSES.map((p) => (
            <Check1 key={p.id} label={p.label} checked={filters.purposes.includes(p.id)} count={counts.purposes[p.id]} onChange={() => onChange({ purposes: toggle(filters.purposes, p.id) })} />
          ))}
        </div>
      </Section>

      <Section title="Skill development" defaultOpen={filters.skills.length > 0}>
        <div className="space-y-0.5">
          {SKILLS.map((s) => (
            <Check1 key={s.id} label={s.label} checked={filters.skills.includes(s.id)} count={counts.skills[s.id]} onChange={() => onChange({ skills: toggle(filters.skills, s.id) })} />
          ))}
        </div>
      </Section>

      <Section title="Availability">
        <Check1 label="In stock only" checked={filters.inStock} count={counts.inStock} onChange={() => onChange({ inStock: !filters.inStock })} />
        <Check1 label="On sale" checked={filters.onSale} count={counts.onSale} onChange={() => onChange({ onSale: !filters.onSale })} />
      </Section>

      <Section title="Customer rating">
        <div className="space-y-0.5">
          {[4, 3].map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-3 rounded-xl px-1.5 py-1.5 text-[0.92rem] hover:bg-ink/5">
              <input type="radio" name="rating" checked={filters.minRating === r} onChange={() => onChange({ minRating: r })} className="peer sr-only" />
              <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full ring-2 ring-ink/25 transition-all peer-checked:ring-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-clay peer-checked:[&>span]:scale-100">
                <span className="h-2.5 w-2.5 scale-0 rounded-full bg-ink transition-transform" />
              </span>
              <span className="flex items-center gap-1.5">
                {r}
                <Star className="h-3.5 w-3.5 fill-mustard text-mustard" strokeWidth={0} /> &amp; up
              </span>
            </label>
          ))}
          {filters.minRating && (
            <button type="button" onClick={() => onChange({ minRating: undefined })} className="mt-2 px-1.5 text-sm font-bold underline underline-offset-4">
              Any rating
            </button>
          )}
        </div>
      </Section>

      {activeFilterCount(filters) > 0 && <p className="sr-only" aria-live="polite">{activeFilterCount(filters)} filters applied</p>}
    </div>
  );
}
