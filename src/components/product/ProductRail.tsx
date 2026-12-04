"use client";

import { useMemo, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ProductSummary } from "@/data/catalog";
import { useLiveProducts } from "@/lib/commerce/live";
import { cn } from "@/lib/cn";
import { ProductCard } from "./ProductCard";

/** A row of product cards you can swipe or step through with the arrows. */
export function ProductRail({
  products: given,
  label,
  className,
  cardClassName = "w-[min(72vw,17rem)] sm:w-[17rem] lg:w-[18.5rem]",
}: {
  products: ProductSummary[];
  label: string;
  className?: string;
  cardClassName?: string;
}) {
  const ref = useRef<HTMLUListElement>(null);
  // show what the admin changed (price, stock, hidden) as well as the built-in catalog data
  const key = given.map((p) => p.id).join(",");
  const ids = useMemo(() => (key ? key.split(",") : []), [key]);
  const live = useLiveProducts(ids);
  const products = live;
  const scrollBy = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.8), behavior: "smooth" });
  };
  if (!products.length) return null;
  const list = products.map((p) => p.id);
  return (
    <div className={cn("group/rail relative", className)}>
      <ul
        ref={ref}
        aria-label={label}
        className="no-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-[var(--gutter)] pb-4 pt-1 lg:mx-0 lg:gap-6 lg:px-0"
      >
        {products.map((p, i) => (
          <li key={p.id} className={cn("shrink-0 snap-start", cardClassName)}>
            <ProductCard product={p} list={list} eager={i < 2} sizes="(min-width: 1024px) 300px, 70vw" />
          </li>
        ))}
      </ul>
      <div className="mt-6 hidden items-center justify-end gap-2 lg:flex">
        <button type="button" onClick={() => scrollBy(-1)} aria-label={`Scroll ${label} left`} className="grid h-11 w-11 place-items-center rounded-full bg-ink/8 transition-colors hover:bg-ink hover:text-bone">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => scrollBy(1)} aria-label={`Scroll ${label} right`} className="grid h-11 w-11 place-items-center rounded-full bg-ink/8 transition-colors hover:bg-ink hover:text-bone">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
