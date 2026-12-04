import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackOrderPage } from "@/components/orders/TrackOrderPage";
import { PageIntro } from "@/components/shop/PageIntro";

export const metadata: Metadata = {
  title: "Track your order",
  description: "See where your ToyTale order is with your order number and the email or phone number used at checkout.",
  alternates: { canonical: "/track-order" },
};

export default function Page() {
  return (
    <>
      <PageIntro eyebrow="Order tracking" title="Where is my order?" intro="Enter your order number and the email or mobile number you used at checkout." crumbs={[{ label: "Home", href: "/" }, { label: "Track order" }]} />
      <section className="page-container section-y-sm">
        <Suspense fallback={<div className="h-48 animate-pulse rounded-[2rem] bg-ink/6" aria-busy="true" />}>
          <TrackOrderPage />
        </Suspense>
      </section>
    </>
  );
}
