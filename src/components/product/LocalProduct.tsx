"use client";

import { PackageSearch } from "lucide-react";
import { CATEGORY_BY_ID } from "@/data/catalog";
import { useHydrated } from "@/hooks/useHydrated";
import { useAdminStore } from "@/store/useAdminStore";
import { relatedProducts } from "@/lib/commerce/related";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { TLink } from "@/components/shell/Transition";
import { ProductBuyPanel } from "./ProductBuyPanel";
import { ProductRail } from "./ProductRail";
import { RecentlyViewed, TrackView } from "./RecentlyViewed";
import { ReviewsSection } from "./ReviewsSection";
import { SectionTitle } from "@/components/ui/SectionTitle";

/**
 * The page for a product that was added in the admin. Those products live only in this browser, so
 * the page is built here from the browser's saved data instead of at build time.
 */
export function LocalProduct({ slug }: { slug: string }) {
  const catalog = useCatalog();
  const hydrated = useHydrated();
  const product = useAdminStore((s) => s.created.find((p) => p.slug === slug));

  if (!hydrated) {
    return <div className="page-container section-y-sm pt-8" aria-busy="true" role="status"><p className="sr-only">Loading product</p></div>;
  }

  if (!product) {
    return (
      <div className="page-container section-y pt-14 text-center">
        <PackageSearch className="mx-auto h-14 w-14 text-ink-soft" />
        <h1 className="display-lg mt-6">We can&rsquo;t find that toy</h1>
        <p className="lead-sm mx-auto mt-4 max-w-[44ch] text-ink-soft">
          Toys added in the demo admin are saved in the browser that made them, so this link only works there.
        </p>
        <TLink href="/shop" className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-8 font-display font-bold text-bone">
          Browse the shop
        </TLink>
      </div>
    );
  }

  const category = CATEGORY_BY_ID[product.categories[0]];
  const related = relatedProducts(product, catalog.products, 8);
  return (
    <article>
      <TrackView productId={product.id} />
      <section className="bg-paper pb-[var(--section-y-sm)] pt-5 sm:pt-8">
        <div className="page-container">
          <Breadcrumbs
            crumbs={[
              { label: "Home", href: "/" },
              { label: "Shop", href: "/shop" },
              { label: category.name, href: `/category/${category.id}` },
              { label: product.name },
            ]}
          />
          <div className="mt-8">
            <ProductBuyPanel
              product={product}
              extra={<p className="mt-6 rounded-2xl bg-mustard/25 p-4 text-sm leading-relaxed">This toy was added in the demo admin and is saved in this browser only.</p>}
            />
          </div>
        </div>
      </section>
      <section className="bg-bone section-y-sm">
        <div className="page-container max-w-3xl">
          <h2 className="display-md">About this toy</h2>
          <p className="body-lg mt-6 text-ink/85">{product.description}</p>
          {product.box.length > 0 && (
            <>
              <h3 className="mt-10 font-display text-lg font-extrabold">What&rsquo;s in the box</h3>
              <ul className="mt-4 list-disc space-y-2 pl-5">
                {product.box.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
      <ReviewsSection product={product} />
      {related.length > 0 && (
        <section className="bg-paper section-y-sm">
          <div className="page-container">
            <SectionTitle eyebrow="Keep exploring" title="You might also like" />
            <ProductRail products={related} label="Related products" className="mt-12" />
          </div>
        </section>
      )}
      <RecentlyViewed excludeId={product.id} className="bg-bone section-y-sm" />
    </article>
  );
}
