import type { Metadata } from "next";
import type { ProductSummary } from "@/data/catalog";
import { getCatalog } from "@/server/catalog";
import { getContent } from "@/server/content";
import { getSettings } from "@/server/settings";
import { BRAND } from "@/data/brand";
import { getSiteUrl } from "@/lib/site";
import { sortProducts } from "@/lib/commerce/filters";
import { CharactersChapter } from "@/components/home/CharactersChapter";
import { FinaleChapter } from "@/components/home/FinaleChapter";
import { PlayStationsChapter } from "@/components/home/PlayStationsChapter";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { AgeTiles } from "@/components/storefront/AgeTiles";
import { CategoryGrid } from "@/components/storefront/CategoryGrid";
import { CollectionsBlock } from "@/components/storefront/CollectionsBlock";
import { FeaturedScroller } from "@/components/storefront/FeaturedScroller";
import { HomeBento } from "@/components/storefront/HomeBento";
import { HomeHero } from "@/components/storefront/HomeHero";
import { HomeProductTabs, type ProductTab } from "@/components/storefront/HomeProductTabs";
import { LearnBlock } from "@/components/storefront/LearnBlock";
import { OffersBlock } from "@/components/storefront/OffersBlock";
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

export default async function HomePage() {
  const [catalog, settings, content] = await Promise.all([getCatalog(), getSettings(), getContent()]);
  const PRODUCTS = catalog.products;
  const popular = sortProducts(PRODUCTS, "popular");
  // the owner's hand-picked toys for the sideways row (any that are sold out make way for popular ones, and the row is never short)
  const picked = content.featured.productIds;
  const favourites = take(catalog.pick(picked), popular, Math.max(4, Math.min(picked.length || 6, 12)));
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
      <HomeHero copy={content.hero} />
      <TrustBar />
      <HomeBento />
      <FeaturedScroller products={favourites} eyebrow={content.featured.eyebrow} title={content.featured.title} href="/shop" hrefLabel={content.featured.buttonLabel} />
      <CategoryGrid />
      <section className="bg-bone section-y-sm" aria-labelledby="best-title">
        <div className="page-container">
          <SectionTitle eyebrow="Shop our favourites" id="best-title" title="What families are buying" className="mb-10" />
          <HomeProductTabs tabs={tabs} />
        </div>
      </section>
      <CharactersChapter eyebrow="Meet the toys in 3D" label="Meet the toys in 3D" pace={64} />
      <AgeTiles />
      <PlayStationsChapter eyebrow="The play room" label="The play room" />
      <LearnBlock />
      <OffersBlock />
      <CollectionsBlock />
      {/* made-up testimonials only while the shop still shows its sample content */}
      {settings.sampleContent && <Testimonials />}
      <RecentlyViewed className="bg-paper section-y-sm" />
      <FinaleChapter eyebrow="Ready when you are" label="Fill the toy box" title="Fill the toy box." lead="Drag a toy onto the cart chest, then another. When it looks right, check out with cash on delivery." />
    </>
  );
}
