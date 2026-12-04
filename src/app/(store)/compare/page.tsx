import type { Metadata } from "next";
import { ComparePage } from "@/components/shop/ComparePage";
import { PageIntro } from "@/components/shop/PageIntro";

export const metadata: Metadata = { title: "Compare toys", description: "Compare toys side by side: price, age, skills and more.", robots: { index: false, follow: true } };

export default function Page() {
  return (
    <>
      <PageIntro eyebrow="Side by side" title="Compare toys" intro="Price, age, skills and availability in one table, so the choice gets easier." crumbs={[{ label: "Home", href: "/" }, { label: "Compare" }]} />
      <section className="page-container section-y-sm">
        <ComparePage />
      </section>
    </>
  );
}
