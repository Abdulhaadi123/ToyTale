import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { CategoryId } from "@/data/catalog";
import { getCatalog } from "@/server/catalog";
import { getCategories } from "@/server/categories";
import { isBackendConfigured } from "@/server/firebase/config";
import { getSettings } from "@/server/settings";
import { getSiteUrl } from "@/lib/site";
import { sortProducts } from "@/lib/commerce/filters";
import { ProductArt } from "@/components/product/art";
import { PageIntro } from "@/components/shop/PageIntro";
import { ShopClient } from "@/components/shop/ShopClient";
import { ShopFallback } from "@/components/shop/ShopFallback";
import { TLink } from "@/components/shell/Transition";

// The categories are the owner's to change, so a category added later is built the first time someone opens it.
export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await getCatalog();
  const c = catalog.categoryById(slug);
  if (!c) return {};
  const n = catalog.inCategory(c.id).length;
  return {
    title: `${c.name} for kids`,
    description: `${c.blurb} Shop ${n} ${c.name.toLowerCase()} with cash on delivery across Pakistan.`,
    alternates: { canonical: `/category/${c.id}` },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const c = catalog.categoryById(slug);
  const settings = await getSettings();
  // a category the shop owner switched off disappears completely (its products stay on sale elsewhere)
  if (!c || (isBackendConfigured() && settings.hiddenCategories.includes(c.id))) notFound();

  const inCat = catalog.inCategory(c.id);
  const first = sortProducts(inCat, "featured").slice(0, 24);
  const others = catalog.categories.filter((x) => x.id !== c.id && !settings.hiddenCategories.includes(x.id)).slice(0, 10);
  const site = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site },
          { "@type": "ListItem", position: 2, name: "Shop", item: `${site}/shop` },
          { "@type": "ListItem", position: 3, name: c.name, item: `${site}/category/${c.id}` },
        ],
      },
      {
        "@type": "CollectionPage",
        name: c.name,
        description: c.blurb,
        url: `${site}/category/${c.id}`,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: first.slice(0, 12).map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: `${site}/product/${p.slug}`,
            name: p.name,
          })),
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageIntro
        eyebrow={`${inCat.length} products`}
        title={c.name}
        intro={c.blurb}
        tint={c.tint}
        crumbs={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }, { label: c.name }]}
        art={
          <div className="h-full w-full rounded-[2.5rem] bg-bone/55 p-4">
            <ProductArt art={c.art} palette={c.palette} />
          </div>
        }
      />

      <section className="page-container section-y-sm">
        <Suspense fallback={<ShopFallback products={first} total={inCat.length} />}>
          <ShopClient lockedCats={[c.id as CategoryId]} emptyHint="Try removing a filter, or look at the other categories below." />
        </Suspense>
      </section>

      <section className="border-t border-ink/10 bg-bone section-y-sm">
        <div className="page-container grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            <p className="eyebrow mb-5 text-ink-soft">Buying guide</p>
            <h2 className="display-md max-w-[22ch]">How to choose {c.name.toLowerCase()}</h2>
            <div className="mt-6 space-y-5 text-ink/80">
              {c.guide.map((para) => (
                <p key={para} className="body-lg max-w-[62ch]">
                  {para}
                </p>
              ))}
            </div>
          </div>
          <div>
            <p className="eyebrow mb-5 text-ink-soft">More categories</p>
            <ul className="flex flex-wrap gap-2.5">
              {others.map((o) => (
                <li key={o.id}>
                  <TLink href={`/category/${o.id}`} className="inline-flex h-11 items-center rounded-full bg-paper px-5 font-display text-sm font-bold ring-1 ring-ink/10 transition-all hover:bg-ink hover:text-bone hover:ring-ink">
                    {o.name}
                  </TLink>
                </li>
              ))}
              <li>
                <TLink href="/shop" className="inline-flex h-11 items-center rounded-full px-5 font-display text-sm font-bold underline underline-offset-4">
                  See all {catalog.products.length} toys
                </TLink>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
