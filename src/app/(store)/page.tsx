import type { Metadata } from "next";
import { PRODUCTS, type ProductSummary } from "@/data/catalog";
import { BRAND } from "@/data/brand";
import { getSiteUrl } from "@/lib/site";
import { sortProducts } from "@/lib/commerce/filters";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { AgeTiles } from "@/components/storefront/AgeTiles";
import { CategoryGrid } from "@/components/storefront/CategoryGrid";
import { CollectionsBlock } from "@/components/storefront/CollectionsBlock";
import { HomeHero } from "@/components/storefront/HomeHero";
import { HomeProductTabs, type ProductTab } from "@/components/storefront/HomeProductTabs";
import { LearnBlock } from "@/components/storefront/LearnBlock";
import { OffersBlock } from "@/components/storefront/OffersBlock";
import { StoryTeaser } from "@/components/storefront/StoryTeaser";
import { Testimonials } from "@/components/storefront/Testimonials";
import { TrustBar } from "@/components/storefront/TrustBar";
import { SectionTitle } from "@/components/ui/SectionTitle";

export const metadata: Metadata = {
  title: { absolute: "ToyTale · Educational, STEM, Montessori & wooden toys in Pakistan" },
  description: BRAND.description,
  alternates: { canonical: "/" },
};

/** Take the first `n` of `primary`, then top up from `fallback` so a group is never short. */
function take(primary: ProductSummary[], fallback: ProductSummary[], n = 8): ProductSummary[] {
  const seen = new Set<string>();
  const out: ProductSummary[] = [];
  for (const p of [...primary, ...fallback]) {
    if (p.stock <= 0 || seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
    if (out.length === n) break;
  }
  return out;
}

export default function HomePage() {
  const popular = sortProducts(PRODUCTS, "popular");
  const tabs: ProductTab[] = [
    { id: "best", label: "Bestsellers", href: "/shop?sort=popular", products: take(popular.filter((p) => p.isBestseller), popular) },
    { id: "new", label: "New arrivals", href: "/shop?sort=newest", products: take(sortProducts(PRODUCTS.filter((p) => p.isNew), "newest"), sortProducts(PRODUCTS, "newest")) },
    { id: "trending", label: "Trending", href: "/shop?sort=popular", products: take(sortProducts(PRODUCTS.filter((p) => p.isTrending), "popular"), popular) },
  ];
  const site = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", name: BRAND.name, url: site, logo: `${site}/icon.png`, description: BRAND.description },
      {
        "@type": "WebSite",
        name: BRAND.name,
        url: site,
        potentialAction: { "@type": "SearchAction", target: `${site}/search?q={search_term_string}`, "query-input": "required name=search_term_string" },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <HomeHero />
      <TrustBar />
      <CategoryGrid />
      <section className="bg-bone section-y-sm" aria-labelledby="best-title">
        <div className="page-container">
          <SectionTitle eyebrow="Shop our favourites" id="best-title" title="What families are buying" className="mb-10" />
          <HomeProductTabs tabs={tabs} />
        </div>
      </section>
      <AgeTiles />
      <LearnBlock />
      <OffersBlock />
      <CollectionsBlock />
      <StoryTeaser />
      <Testimonials />
      <RecentlyViewed className="bg-paper section-y-sm" />
    </>
  );
}
