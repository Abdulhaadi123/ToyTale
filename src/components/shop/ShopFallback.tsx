import type { ProductSummary } from "@/data/catalog";
import { ProductCard } from "@/components/product/ProductCard";

/**
 * What the server sends before the interactive listing takes over, so search engines (and slow
 * connections) get real products in the HTML. It matches the listing's grid, and the toolbar row is
 * as tall as the live one (its sort menu is 3rem high, then 1.5rem of space, then the grid's 1.5rem
 * top margin), so the toys do not jump down when the live listing replaces this one.
 */
export function ShopFallback({ products, total }: { products: ProductSummary[]; total: number }) {
  return (
    <div className="lg:pl-[calc(17.5rem+2.5rem)] xl:pl-[calc(19rem+3.5rem)]">
      <div className="pb-6">
        <p className="flex h-12 items-center text-[0.95rem] text-ink-soft">
          <strong className="mr-1 font-display text-lg font-extrabold text-ink">{total}</strong> toys
        </p>
      </div>
      <h2 className="sr-only">Products</h2>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:gap-x-8">
        {products.map((p, i) => (
          <li key={p.id} className="card-in min-w-0">
            <ProductCard product={p} eager={i < 4} />
          </li>
        ))}
      </ul>
    </div>
  );
}
