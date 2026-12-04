import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/shop/PageIntro";
import { ShopClient } from "@/components/shop/ShopClient";

export const metadata: Metadata = {
  title: "Search",
  description: "Search all toys, categories and brands.",
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <>
      <PageIntro eyebrow="Search" title="Search results" crumbs={[{ label: "Home", href: "/" }, { label: "Search" }]} />
      <section className="page-container section-y-sm">
        <Suspense fallback={<p className="py-20 text-center text-ink-soft">Searching…</p>}>
          <ShopClient emptyHint="Check the spelling, try a broader word such as “blocks” or “science”, or browse the categories." />
        </Suspense>
      </section>
    </>
  );
}
