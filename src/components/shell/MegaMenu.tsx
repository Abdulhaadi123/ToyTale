"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { AGE_BANDS } from "@/data/catalog";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { cn } from "@/lib/cn";
import { ProductThumb } from "@/components/product/ProductThumb";
import { ProductArt } from "@/components/product/art";
import { TLink } from "./Transition";
import { useVisibleCategories } from "@/lib/commerce/useCategories";

/** The "Shop by category" dropdown in the header: all categories, ages and two bestsellers. */
export function MegaMenu() {
  const categories = useVisibleCategories();
  const catalog = useCatalog();
  const counts = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, catalog.inCategory(c.id).length])), [categories, catalog]);
  const featured = useMemo(() => catalog.products.filter((p) => p.isBestseller && p.stock > 0).slice(0, 2), [catalog]);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  const clear = () => {
    if (timer.current) window.clearTimeout(timer.current);
  };
  const show = () => {
    clear();
    setOpen(true);
  };
  const hideSoon = () => {
    clear();
    timer.current = window.setTimeout(() => setOpen(false), 140);
  };

  // close the menu whenever the page changes (adjusting state while rendering, not in an effect)
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="static" onPointerEnter={(e) => e.pointerType === "mouse" && show()} onPointerLeave={(e) => e.pointerType === "mouse" && hideSoon()}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mega-menu"
        className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 font-display text-[0.92rem] font-bold transition-colors hover:bg-ink/6", open && "bg-ink/6")}
      >
        Categories
        <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", open && "rotate-180")} />
      </button>

      <div
        id="mega-menu"
        hidden={!open}
        onPointerEnter={clear}
        className="absolute inset-x-3 top-full z-[66] mx-auto mt-2 max-w-[calc(var(--content-max)+var(--gutter)*2)] rounded-[2rem] bg-bone shadow-lift ring-1 ring-ink/10 sm:inset-x-5"
      >
        <div className="grid gap-10 px-9 py-9 lg:grid-cols-[minmax(0,3.5fr)_minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div>
            <p className="eyebrow mb-5 text-ink-soft">All categories</p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-1 xl:grid-cols-3">
              {categories.map((c) => (
                <li key={c.id}>
                  <TLink href={`/category/${c.id}`} className="group flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-ink/5">
                    <span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl p-1" style={{ backgroundColor: c.tint }}>
                      <ProductArt art={c.art} palette={c.palette} />
                    </span>
                    <span className="min-w-0">
                      <span className="block line-clamp-2 font-display text-[0.92rem] font-bold leading-tight group-hover:underline">{c.name}</span>
                      <span className="block text-xs text-ink-soft">{counts[c.id]} products</span>
                    </span>
                  </TLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="eyebrow mb-5 text-ink-soft">Shop by age</p>
            <ul className="space-y-1">
              {AGE_BANDS.map((a) => (
                <li key={a.id}>
                  <TLink href={`/shop?age=${a.id}`} className="flex items-center gap-3 rounded-2xl px-2 py-2 font-display text-[0.92rem] font-bold transition-colors hover:bg-ink/5">
                    <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ backgroundColor: a.accent }} />
                    {a.label}
                  </TLink>
                </li>
              ))}
            </ul>
            <TLink href="/shop" className="mt-4 inline-block px-2 font-display text-sm font-bold underline underline-offset-4">
              Shop all toys
            </TLink>
          </div>

          <div>
            <p className="eyebrow mb-5 text-ink-soft">Bestsellers</p>
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-1 xl:grid-cols-2">
              {featured.map((p) => (
                <li key={p.id}>
                  <TLink href={`/product/${p.slug}`} className="group block">
                    <span className="block overflow-hidden rounded-2xl ring-1 ring-ink/5">
                      <ProductThumb product={p} sizes="180px" />
                    </span>
                    <span className="mt-2 block line-clamp-2 font-display text-[0.85rem] font-bold leading-snug group-hover:underline">{p.name}</span>
                  </TLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
