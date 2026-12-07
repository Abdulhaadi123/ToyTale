"use client";

import { Scale, X } from "lucide-react";
import { AGE_BANDS, CATEGORY_BY_ID, PURPOSES, SKILLS, brandName } from "@/data/catalog";
import { useLiveProducts } from "@/lib/commerce/live";
import { useHydrated } from "@/hooks/useHydrated";
import { COMPARE_MAX, useCompareStore } from "@/store/useShopperStore";
import { AddButton } from "@/components/cart/AddButton";
import { PriceBlock, StockNote } from "@/components/product/PriceBlock";
import { ProductThumb } from "@/components/product/ProductThumb";
import { TLink } from "@/components/shell/Transition";
import { RatingStars } from "@/components/ui/RatingStars";
import { EmptyState, ghostButton, linkButton } from "@/components/ui/EmptyState";

export function ComparePage() {
  const hydrated = useHydrated();
  const ids = useCompareStore((s) => s.ids);
  const remove = useCompareStore((s) => s.remove);
  const clear = useCompareStore((s) => s.clear);
  const products = useLiveProducts(ids);

  if (!hydrated) return <div className="h-72 animate-pulse rounded-[2rem] bg-ink/6" aria-busy="true" />;
  if (products.length === 0) {
    return (
      <EmptyState icon={<Scale />} title="Nothing to compare yet" text={`Pick up to ${COMPARE_MAX} toys with the scales button on a product card, then see them side by side here.`}>
        <TLink href="/shop" className={linkButton}>
          Browse toys
        </TLink>
        <TLink href="/collections" className={ghostButton}>
          See collections
        </TLink>
      </EmptyState>
    );
  }

  const rows: { label: string; render: (i: number) => React.ReactNode }[] = [
    { label: "Price", render: (i) => <PriceBlock product={products[i]} size="md" /> },
    { label: "Rating", render: (i) => <RatingStars value={products[i].rating} count={products[i].reviewCount} /> },
    { label: "Availability", render: (i) => <StockNote stock={products[i].stock} /> },
    { label: "Brand", render: (i) => brandName(products[i].brand) },
    { label: "Category", render: (i) => CATEGORY_BY_ID[products[i].categories[0]].name },
    { label: "Age", render: (i) => `${products[i].ageLabel}` },
    { label: "Age bands", render: (i) => products[i].ageBands.map((b) => AGE_BANDS.find((a) => a.id === b)?.short).join(", ") },
    { label: "Skills", render: (i) => products[i].skills.map((s) => SKILLS.find((x) => x.id === s)?.label).join(", ") },
    { label: "Good for", render: (i) => products[i].purposes.map((s) => PURPOSES.find((x) => x.id === s)?.label).join(", ") },
    { label: "Options", render: (i) => (products[i].variants ? `${products[i].variants?.options.length} ${products[i].variants?.label.toLowerCase()}s` : "None") },
  ];

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-ink-soft">Comparing {products.length} of {COMPARE_MAX} toys.</p>
        <button type="button" onClick={clear} className="inline-flex h-11 items-center rounded-full px-5 font-display text-sm font-bold ring-2 ring-ink/20 transition-colors hover:ring-ink">
          Clear comparison
        </button>
      </div>
      <div className="relative -mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)] pb-4 lg:mx-0 lg:px-0">
        <table className="w-full min-w-[40rem] border-separate border-spacing-0 text-left">
          <caption className="sr-only">Product comparison</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-28 bg-paper align-bottom sm:w-40" />
              {products.map((p) => (
                <th key={p.id} scope="col" className="w-[14rem] min-w-[11rem] px-3 pb-6 align-top font-normal">
                  <div className="relative">
                    <TLink href={`/product/${p.slug}`} className="block overflow-hidden rounded-[1.4rem] shadow-paper">
                      <ProductThumb product={p} sizes="224px" />
                    </TLink>
                    <button type="button" onClick={() => remove(p.id)} aria-label={`Remove ${p.name} from comparison`} className="absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-bone/95 shadow-paper hover:bg-ink hover:text-bone">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <TLink href={`/product/${p.slug}`} className="mt-4 block font-display text-[1.02rem] font-extrabold leading-snug hover:underline">
                    {p.name}
                  </TLink>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={r.label}>
                <th scope="row" className={`sticky left-0 z-10 border-t border-ink/10 py-4 pr-3 text-sm font-semibold text-ink-soft ${ri % 2 ? "bg-paper" : "bg-paper"}`}>
                  {r.label}
                </th>
                {products.map((p, i) => (
                  <td key={p.id} className="border-t border-ink/10 px-3 py-4 align-top text-[0.93rem] leading-snug">
                    {r.render(i)}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row" className="sticky left-0 z-10 border-t border-ink/10 bg-paper" />
              {products.map((p) => (
                <td key={p.id} className="border-t border-ink/10 px-3 py-5">
                  <AddButton product={p} variant="pill" label={p.variants ? "Options" : "Add to cart"} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
