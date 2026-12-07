import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brandName } from "@/data/catalog";
import { toyById } from "@/data/toys";
import { absoluteUrl, getSiteUrl } from "@/lib/site";
import { relatedProducts } from "@/lib/commerce/related";
import { getCatalog, getProductPage } from "@/server/catalog";
import { isBackendConfigured } from "@/server/firebase/config";
import { approvedReviews } from "@/server/reviews";
import { getSettings } from "@/server/settings";
import { LocalProduct } from "@/components/product/LocalProduct";
import { ProductBuyPanel } from "@/components/product/ProductBuyPanel";
import { ProductDetails } from "@/components/product/ProductDetails";
import { ProductRail } from "@/components/product/ProductRail";
import { RecentlyViewed, TrackView } from "@/components/product/RecentlyViewed";
import { ReviewsSection } from "@/components/product/ReviewsSection";
import { StorySections } from "@/components/product/StorySections";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { TLink } from "@/components/shell/Transition";
import { ArrowRight, Check } from "lucide-react";

/** Products added in the demo admin live in the visitor's browser; their pages are built on demand. */
const LOCAL_PREFIX = "local-";

// Products added after the last build are rendered the first time they are asked for (dynamicParams defaults to true).
export async function generateStaticParams() {
  return (await getCatalog()).products.map((p) => ({ slug: p.slug }));
}

const firstSentences = (text: string, max = 150) => {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(" "));
  return `${cut.slice(0, end > 60 ? end : max).replace(/[.,;:]$/, "")}…`;
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = (await getProductPage(slug))?.detail;
  if (!p) return { title: "Product", robots: { index: false, follow: false } };
  const category = (await getCatalog()).categoryById(p.categories[0]);
  const title = category ? `${p.name} · ${category.name}` : p.name;
  const description = `${p.tagline}. ${firstSentences(p.description, 120)} Ages ${p.ageLabel}. Cash on delivery across Pakistan.`;
  return {
    title,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: {
      type: "website",
      title: p.name,
      description,
      url: `/product/${p.slug}`,
      ...(p.media.kind === "photo" && !p.media.svg ? { images: [{ url: p.media.src, width: 1024, height: 1024, alt: p.name }] } : {}),
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = (await getProductPage(slug))?.detail;
  if (!product) {
    if (slug.startsWith(LOCAL_PREFIX)) return <LocalProduct slug={slug} />;
    notFound();
  }

  const story = product.hasStory ? toyById(product.id) : undefined;
  const live = isBackendConfigured();
  const [catalog, settings, liveReviews] = await Promise.all([getCatalog(), getSettings(), live ? approvedReviews(product.id) : Promise.resolve([])]);
  // a toy always shows one of its categories (the first one that still exists)
  const category = product.categories.map((id) => catalog.categoryById(id)).find(Boolean) ?? catalog.categories[0];
  const related = relatedProducts(product, catalog.products, 10);
  const collection = catalog.collections.find((c) => c.productIds.includes(product.id));
  const site = getSiteUrl();
  // a photo uploaded to Cloudinary is already a full address; one from the site's own /images folder is a path
  const image = product.media.kind === "photo" && !product.media.svg ? absoluteUrl(site, product.media.src) : `${site}/opengraph-image`;

  // Structured data. Ratings and reviews are included only when they are real customer reviews: the sample
  // reviews of the demo and the starter shop must not be published to search engines as if they were real.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site },
          { "@type": "ListItem", position: 2, name: "Shop", item: `${site}/shop` },
          { "@type": "ListItem", position: 3, name: category.name, item: `${site}/category/${category.id}` },
          { "@type": "ListItem", position: 4, name: product.name, item: `${site}/product/${product.slug}` },
        ],
      },
      {
        "@type": "Product",
        name: product.name,
        description: product.description,
        sku: product.sku,
        image,
        brand: { "@type": "Brand", name: brandName(product.brand) },
        category: category.name,
        audience: { "@type": "PeopleAudience", suggestedMinAge: product.ageMin, suggestedMaxAge: product.ageMax },
        offers: {
          "@type": "Offer",
          url: `${site}/product/${product.slug}`,
          priceCurrency: "PKR",
          price: product.salePrice ?? product.price,
          availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
        },
        ...(liveReviews.length
          ? {
              aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount, bestRating: 5 },
              review: liveReviews.slice(0, 5).map((r) => ({
                "@type": "Review",
                name: r.title,
                reviewBody: r.body,
                datePublished: r.date,
                author: { "@type": "Person", name: r.author },
                reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
              })),
            }
          : {}),
      },
    ],
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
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
              extra={
                <ul className="mt-8 space-y-2.5 text-[0.95rem]" aria-label="Highlights">
                  {product.highlights.slice(0, 4).map((h) => (
                    <li key={h} className="flex items-start gap-3">
                      <Check className="mt-0.5 h-5 w-5 shrink-0 text-sage-deep" strokeWidth={2.6} />
                      {h}
                    </li>
                  ))}
                </ul>
              }
            />
          </div>
        </div>
      </section>

      <ProductDetails product={product} />

      {story && <StorySections toy={story} />}

      <ReviewsSection product={product} live={live} liveReviews={liveReviews} showSamples={settings.sampleContent} />

      {related.length > 0 && (
        <section className="bg-paper section-y-sm" aria-label="You might also like">
          <div className="page-container">
            <SectionTitle
              eyebrow="Keep exploring"
              title="You might also like"
             
              actions={
                <TLink href={`/category/${category.id}`} className="group inline-flex items-center gap-2 font-display font-bold underline-offset-4 hover:underline">
                  More {category.name.toLowerCase()}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </TLink>
              }
            />
            <ProductRail products={related} label="Related products" className="mt-12" />
            {collection && (
              <p className="mt-6 text-ink-soft">
                Part of{" "}
                <TLink href={`/collections/${collection.id}`} className="font-bold text-ink underline underline-offset-4">
                  {collection.name}
                </TLink>
                .
              </p>
            )}
          </div>
        </section>
      )}

      <RecentlyViewed excludeId={product.id} className="bg-bone section-y-sm" />
    </article>
  );
}
