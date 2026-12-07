import type { Metadata } from "next";
import { WishlistPage } from "@/components/shop/WishlistPage";
import { PageIntro } from "@/components/shop/PageIntro";

export const metadata: Metadata = { title: "Your wishlist", description: "Toys you have saved for later.", robots: { index: false, follow: true } };

export default function Page() {
  return (
    <>
      <PageIntro eyebrow="Saved for later" title="Your wishlist" intro="The toys you have hearted, kept safe on this device." crumbs={[{ label: "Home", href: "/" }, { label: "Wishlist" }]} />
      <section className="page-container section-y-sm">
        <WishlistPage />
      </section>
    </>
  );
}
