"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { ProductSummary } from "@/data/catalog";
import { useLiveProducts } from "@/lib/commerce/live";
import { cn } from "@/lib/cn";
import { ProductCard } from "@/components/product/ProductCard";
import { TLink } from "@/components/shell/Transition";

export interface ProductTab {
  id: string;
  label: string;
  href: string;
  products: ProductSummary[];
}

/** Bestsellers, new arrivals and trending toys in one tidy block, so the home page stays calm. */
export function HomeProductTabs({ tabs }: { tabs: ProductTab[] }) {
  const [active, setActive] = useState(tabs[0].id);
  const tab = tabs.find((t) => t.id === active) ?? tabs[0];
  const ids = tab.products.map((p) => p.id);
  const live = useLiveProducts(ids);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div role="tablist" aria-label="Product groups" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={t.id === active}
              aria-controls="home-tab-panel"
              onClick={() => setActive(t.id)}
              className={cn("h-12 rounded-full px-6 font-display text-[0.95rem] font-bold transition-all duration-300", t.id === active ? "bg-ink text-bone shadow-paper" : "bg-bone ring-1 ring-ink/12 hover:ring-ink/40")}
            >
              {t.label}
            </button>
          ))}
        </div>
        <TLink href={tab.href} className="group inline-flex items-center gap-2 font-display font-bold underline-offset-4 hover:underline">
          View all {tab.label.toLowerCase()} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </TLink>
      </div>
      <div id="home-tab-panel" role="tabpanel" aria-labelledby={`tab-${tab.id}`}>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
          {live.map((p) => (
            <li key={p.id} className="card-in min-w-0">
              <ProductCard product={p} list={ids} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
