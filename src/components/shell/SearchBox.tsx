"use client";

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { brandName } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";
import { useCatalog, useSiteLinks } from "@/components/backend/CatalogProvider";
import { useLiveCatalog } from "@/lib/commerce/live";
import { searchCategories, searchProducts } from "@/lib/commerce/search";
import { trackSearch } from "@/lib/commerce/trackSearch";
import { useUIStore } from "@/store/useUIStore";
import { ProductThumb } from "@/components/product/ProductThumb";

interface Option {
  id: string;
  href: string;
  label: string;
  hint?: string;
  kind: "product" | "category" | "term" | "all";
  product?: ReturnType<typeof searchProducts>[number];
}

/**
 * Search with autocomplete: products, categories and popular searches as you type.
 * A proper combobox: arrow keys move through the list, Enter opens, Escape closes.
 */
export function SearchBox({ className, autoFocus = false, onDone }: { className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const catalog = useLiveCatalog();
  const { popularSearches } = useSiteLinks();
  const { categories } = useCatalog();
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const deferred = useDeferredValue(q);
  const setSearchOpen = useUIStore((s) => s.setSearchOpen);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const options = useMemo<Option[]>(() => {
    const term = deferred.trim();
    if (!term) {
      return popularSearches.map((t) => ({ id: `t-${t}`, kind: "term" as const, href: `/search?q=${encodeURIComponent(t)}`, label: t }));
    }
    const products = searchProducts(catalog, term, 6, categories);
    const cats = searchCategories(term, 3, categories);
    return [
      ...products.map((p) => ({ id: `p-${p.id}`, kind: "product" as const, href: `/product/${p.slug}`, label: p.name, hint: formatPKR(p.salePrice ?? p.price), product: p })),
      ...cats.map((c) => ({ id: `c-${c.id}`, kind: "category" as const, href: `/category/${c.id}`, label: c.name, hint: "Category" })),
      { id: "all", kind: "all" as const, href: `/search?q=${encodeURIComponent(term)}`, label: `See all results for “${term}”` },
    ];
  }, [deferred, catalog, categories, popularSearches]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const go = (href: string, opt?: Option) => {
    // picking a suggestion skips the results page, so count the words typed here (the results page counts the others)
    if (opt && (opt.kind === "product" || opt.kind === "category") && deferred.trim()) trackSearch(deferred, Math.max(1, options.filter((o) => o.kind === "product").length));
    setOpen(false);
    setActive(-1);
    setSearchOpen(false);
    onDone?.();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (e.key === "Escape") {
      if (open) {
        e.stopPropagation();
        setOpen(false);
      } else {
        setQ("");
        onDone?.();
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const opt = options[active];
      if (opt) go(opt.href, opt);
      else if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`);
    }
  };

  const listId = `${uid}-list`;
  const showEmpty = deferred.trim() && options.length === 1;

  return (
    <div ref={rootRef} className={cn("relative", className)} role="search">
      <label htmlFor={`${uid}-input`} className="sr-only">
        Search toys, categories and brands
      </label>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 h-[1.15rem] w-[1.15rem] -translate-y-1/2 text-ink-soft" />
        <input
          id={`${uid}-input`}
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${uid}-opt-${active}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Search toys, categories, brands…"
          className="h-12 w-full rounded-full bg-ink/6 pl-12 pr-12 text-[0.95rem] outline-none ring-1 ring-transparent transition-all placeholder:text-ink-soft/80 hover:bg-ink/8 focus:bg-bone focus:ring-2 focus:ring-clay"
        />
        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full hover:bg-ink/10"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute inset-x-0 top-[calc(100%+0.6rem)] z-[70] overflow-hidden rounded-[1.6rem] bg-bone shadow-lift ring-1 ring-ink/10">
          {!deferred.trim() && <p className="eyebrow px-5 pb-1 pt-4 text-ink-soft">Popular searches</p>}
          <ul id={listId} role="listbox" aria-label="Search suggestions" className="max-h-[min(26rem,70svh)] overflow-y-auto overscroll-contain p-2">
            {options.map((o, i) => (
              <li
                key={o.id}
                id={`${uid}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(o.href, o)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors",
                  i === active ? "bg-ink/7" : "hover:bg-ink/5",
                  o.kind === "all" && "mt-1 border-t border-ink/10 font-display font-bold"
                )}
              >
                {o.kind === "product" && o.product ? (
                  <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                    <ProductThumb product={o.product} sizes="48px" />
                  </span>
                ) : (
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink/6 text-ink-soft">
                    {o.kind === "all" ? <ArrowRight className="h-5 w-5" /> : <Search className="h-4 w-4" />}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.95rem] font-semibold">{o.label}</span>
                  {o.kind === "product" && o.product && <span className="block truncate text-xs text-ink-soft">{brandName(o.product.brand)}</span>}
                </span>
                {o.hint && <span className="shrink-0 text-sm font-bold text-ink-soft">{o.hint}</span>}
              </li>
            ))}
          </ul>
          {showEmpty && <p className="px-5 pb-4 text-sm text-ink-soft">No exact matches. Try a broader word like “blocks” or “science”.</p>}
        </div>
      )}
    </div>
  );
}
