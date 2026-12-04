import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmationPage } from "@/components/orders/ConfirmationPage";

export const metadata: Metadata = { title: "Order placed", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <section className="page-container pb-[var(--section-y-sm)] pt-8 sm:pt-12">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[2rem] bg-ink/6" aria-busy="true" />}>
        <ConfirmationPage />
      </Suspense>
    </section>
  );
}
