"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import type { CategoryId } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { trapFocus } from "@/lib/focus";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { useLiveCatalog } from "@/lib/commerce/live";
import {
  EMPTY_FILTERS, SORTS, activeFilterCount, facetCounts, filterProducts, parseFilters, serializeFilters, sortProducts,
  type ShopFilters, type SortId,
} from "@/lib/commerce/filters";
import { searchProducts } from "@/lib/commerce/search";
import { trackSearch } from "@/lib/commerce/trackSearch";
import { ProductCard } from "@/components/product/ProductCard";
import { ActiveFilters } from "./ActiveFilters";
import { FilterPanel } from "./FilterPanel";

const PAGE = 24;

interface ShopClientProps {
  /** a category page: these categories are fixed and the category filter is hidden */
  lockedCats?: CategoryId[];
  /** a curated set (a collection): only these products are listed */
  restrictIds?: string[];
  /** label for the empty state */
  emptyHint?: string;
}

/**
 * The product listing used by the shop, category, collection and search pages. Filters,
 * sorting and the search text live in the URL so any view can be shared or bookmarked.
 */
export function ShopClient({ lockedCats, restrictIds, emptyHint }: ShopClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const catalog = useLiveCatalog();
  const catalogData = useCatalog();
  const [sheet, setSheet] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState<{ key: string; n: number }>({ key: "", n: PAGE });

  const filters = useMemo<ShopFilters>(() => {
    const f = parseFilters(params, catalogData.categories);
    return lockedCats ? { ...f, cats: lockedCats } : f;
  }, [params, lockedCats, catalogData.categories]);

  // the pool the filters work on: the whole catalog, or just this collection
  const pool = useMemo(() => {
    const ids = restrictIds ? new Set(restrictIds) : null;
    return catalog.filter((p) => (ids ? ids.has(p.id) : true));
  }, [catalog, restrictIds]);

  // a search narrows the pool first (ranked by relevance), then the filters apply on top
  const searched = useMemo(() => (filters.q ? searchProducts(pool, filters.q, 300, catalogData.categories) : pool), [pool, filters.q, catalogData.categories]);
  // tell the shop what people look for (the words only; it does nothing in the offline demo)
  const searchedCount = searched.length;
  useEffect(() => {
    if (filters.q) trackSearch(filters.q, searchedCount);
  }, [filters.q, searchedCount]);
  const noQ = useMemo(() => ({ ...filters, q: "" }), [filters]);
  const results = useMemo(() => {
    const filtered = filterProducts(searched, noQ);
    return filters.q && filters.sort === "featured" ? filtered : sortProducts(filtered, filters.sort);
  }, [searched, noQ, filters.q, filters.sort]);
  const counts = useMemo(() => facetCounts(searched, noQ, catalogData.categories), [searched, noQ, catalogData.categories]);

  const key = serializeFilters(filters);
  const shown = limit.key === key ? limit.n : PAGE;
  const visible = results.slice(0, shown);
  const listIds = useMemo(() => results.map((p) => p.id), [results]);

  const update = useCallback(
    (patch: Partial<ShopFilters>) => {
      const next: ShopFilters = { ...filters, ...patch };
      if (lockedCats) next.cats = [];
      const qs = serializeFilters(next);
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [filters, lockedCats, pathname, router]
  );
  const clear = useCallback(() => update({ ...EMPTY_FILTERS, sort: filters.sort, q: "" }), [update, filters.sort]);

  useEffect(() => {
    if (!sheet) return;
    lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheet(false);
      if (e.key === "Tab" && sheetRef.current) trapFocus(e, sheetRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [sheet]);

  const count = activeFilterCount({ ...filters, cats: lockedCats ? [] : filters.cats });
  const hasMore = shown < results.length;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[17.5rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)] xl:gap-14">
      {/* desktop filters */}
      <aside className="sticky top-[calc(var(--chrome-offset)+0.5rem)] hidden max-h-[calc(100svh-var(--chrome-offset)-1.5rem)] overflow-y-auto rounded-[1.75rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 lg:block" aria-label="Filters" data-lenis-prevent>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold">Filters</h2>
          {count > 0 && (
            <button type="button" onClick={clear} className="text-sm font-bold underline underline-offset-4">
              Clear all
            </button>
          )}
        </div>
        <FilterPanel filters={filters} counts={counts} onChange={update} hideCategories={!!lockedCats} />
      </aside>

      <div className="min-w-0">
        {/* toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pb-6">
          <p className="text-[0.95rem] text-ink-soft" aria-live="polite">
            <strong className="font-display text-lg font-extrabold text-ink">{results.length}</strong> {results.length === 1 ? "toy" : "toys"}
            {filters.q && <> for “{filters.q}”</>}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSheet(true)}
              className="inline-flex h-12 items-center gap-2.5 rounded-full bg-ink px-5 font-display text-sm font-bold text-bone lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters{count > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-mustard px-1 text-xs text-ink">{count}</span>}
            </button>
            <label className="relative flex items-center">
              <span className="sr-only">Sort products</span>
              <select
                value={filters.sort}
                onChange={(e) => update({ sort: e.target.value as SortId })}
                className="h-12 cursor-pointer appearance-none rounded-full bg-ink/8 pl-5 pr-11 font-display text-sm font-bold outline-offset-2 transition-colors hover:bg-ink/12"
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 h-4 w-4" />
            </label>
          </div>
        </div>

        <ActiveFilters filters={{ ...filters, cats: lockedCats ? [] : filters.cats }} onChange={update} onClear={clear} />

        {results.length === 0 ? (
          <div className="mt-6 rounded-[2rem] bg-bone p-10 text-center shadow-paper sm:p-16">
            <h2 className="display-md">No toys match these filters.</h2>
            <p className="mx-auto mt-4 max-w-md text-ink-soft">{emptyHint ?? "Try removing a filter or two, or browse a different category."}</p>
            <button type="button" onClick={clear} className="mt-8 h-12 rounded-full bg-ink px-7 font-display font-bold text-bone transition-transform hover:scale-105">
              Clear all filters
            </button>
          </div>
        ) : (
          <>
            <h2 className="sr-only">Products</h2>
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:gap-x-8" aria-label="Products">
              {visible.map((p, i) => (
                <li key={p.id} className="card-in min-w-0 [content-visibility:auto] [contain-intrinsic-size:auto_26rem]">
                  <ProductCard product={p} list={listIds} eager={i < 4} sizes="(min-width: 1280px) 290px, (min-width: 1024px) 28vw, (min-width: 768px) 30vw, 46vw" />
                </li>
              ))}
            </ul>

            <div className="mt-16 flex flex-col items-center gap-4 text-center">
              <p className="text-sm text-ink-soft">
                Showing {visible.length} of {results.length}
              </p>
              <div className="h-1.5 w-48 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
                <div className="h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${(visible.length / results.length) * 100}%` }} />
              </div>
              {hasMore && (
                <button
                  type="button"
                  onClick={() => setLimit({ key, n: shown + PAGE })}
                  className="mt-2 h-14 rounded-full bg-ink px-9 font-display text-base font-bold text-bone shadow-[0_5px_0_0_var(--color-ink-deep)] transition-all hover:translate-y-[2px] hover:shadow-[0_3px_0_0_var(--color-ink-deep)] active:translate-y-[5px] active:shadow-none"
                >
                  Load {Math.min(PAGE, results.length - shown)} more
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* phone filters */}
      <AnimatePresence>
        {sheet && (
          <motion.div className="fixed inset-0 z-[85] flex items-end bg-ink-deep/60 backdrop-blur-[3px] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)}>
            <motion.div
              ref={sheetRef}
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 34, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90svh] w-full flex-col overflow-hidden rounded-t-[2rem] bg-paper"
            >
              <div className="flex items-center justify-between px-6 pb-4 pt-6">
                <h2 className="font-display text-xl font-extrabold">Filters</h2>
                <button type="button" onClick={() => setSheet(false)} aria-label="Close filters" className="grid h-10 w-10 place-items-center rounded-full bg-ink text-bone">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-ink/10 px-6 py-6">
                <FilterPanel filters={filters} counts={counts} onChange={update} hideCategories={!!lockedCats} />
              </div>
              <div className="flex gap-3 border-t border-ink/10 bg-bone px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
                <button type="button" onClick={clear} className={cn("h-13 flex-1 rounded-full font-display font-bold ring-2 ring-ink/20", count === 0 && "opacity-50")}>
                  Clear all
                </button>
                <button type="button" onClick={() => setSheet(false)} className="h-13 flex-[1.6] rounded-full bg-clay font-display font-bold text-bone">
                  Show {results.length} {results.length === 1 ? "toy" : "toys"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
