import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { COLLECTIONS, collectionById, productsInCollection } from "@/data/catalog";
import { ProductArt } from "@/components/product/art";
import { PageIntro } from "@/components/shop/PageIntro";
import { ShopClient } from "@/components/shop/ShopClient";
import { ShopFallback } from "@/components/shop/ShopFallback";
import { TLink } from "@/components/shell/Transition";

export const dynamicParams = false;

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ slug: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = collectionById(slug);
  if (!c) return {};
  return { title: c.name, description: c.blurb, alternates: { canonical: `/collections/${c.id}` } };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = collectionById(slug);
  if (!c) notFound();
  const items = productsInCollection(c.id);

  return (
    <>
      <PageIntro
        eyebrow={c.kicker}
        title={c.name}
        intro={
          <>
            {c.blurb} <span className="story-voice text-ink/80">{c.storyLine}</span>
          </>
        }
        tint={c.tint}
        crumbs={[{ label: "Home", href: "/" }, { label: "Collections", href: "/collections" }, { label: c.name }]}
        art={
          <div className="h-full w-full rounded-[2.5rem] bg-bone/55 p-4">
            <ProductArt art={c.art} palette={c.palette} />
          </div>
        }
      />
      <section className="page-container section-y-sm">
        <Suspense fallback={<ShopFallback products={items} total={items.length} />}>
          <ShopClient restrictIds={c.productIds} />
        </Suspense>
      </section>
      <section className="border-t border-ink/10 bg-bone py-14">
        <div className="page-container flex flex-wrap items-center justify-between gap-6">
          <p className="lead-sm max-w-[44ch] text-ink-soft">Want to see how these toys fit into the story?</p>
          <TLink href="/story" className="inline-flex h-12 items-center rounded-full bg-ink px-7 font-display font-bold text-bone transition-transform hover:scale-105">
            Read the ToyTale story
          </TLink>
        </div>
      </section>
    </>
  );
}
