import type { Metadata } from "next";
import { Suspense } from "react";
import { CATEGORIES } from "@/data/catalog";
import { getCatalog } from "@/server/catalog";
import { sortProducts } from "@/lib/commerce/filters";
import { PageIntro } from "@/components/shop/PageIntro";
import { ShopClient } from "@/components/shop/ShopClient";
import { ShopFallback } from "@/components/shop/ShopFallback";
import { TLink } from "@/components/shell/Transition";

export async function generateMetadata(): Promise<Metadata> {
  const { products } = await getCatalog();
  return {
    title: "Shop all toys",
    description: `Browse ${products.length} educational, STEM, Montessori, wooden and creative toys for ages 0 to 14. Filter by age, price, brand and skill. Cash on delivery across Pakistan.`,
    alternates: { canonical: "/shop" },
  };
}

export default async function ShopPage() {
  const PRODUCTS = (await getCatalog()).products;
  const first = sortProducts(PRODUCTS, "featured").slice(0, 24);
  return (
    <>
      <PageIntro
        eyebrow="The shop"
        title="All toys"
        intro={`${PRODUCTS.length} toys in ${CATEGORIES.length} categories. Filter by age, price, brand and the skills they help children practise.`}
        crumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]}
      >
        <ul className="no-scrollbar -mx-[var(--gutter)] flex gap-2.5 overflow-x-auto px-[var(--gutter)] pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0" aria-label="Browse by category">
          {CATEGORIES.map((c) => (
            <li key={c.id} className="shrink-0">
              <TLink href={`/category/${c.id}`} className="inline-flex h-11 items-center rounded-full bg-bone px-5 font-display text-sm font-bold shadow-paper transition-all hover:-translate-y-0.5 hover:bg-ink hover:text-bone">
                {c.name}
              </TLink>
            </li>
          ))}
        </ul>
      </PageIntro>
      <section className="page-container section-y-sm">
        <Suspense fallback={<ShopFallback products={first} total={PRODUCTS.length} />}>
          <ShopClient />
        </Suspense>
      </section>
    </>
  );
}
