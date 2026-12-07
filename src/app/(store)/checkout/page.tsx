import type { Metadata } from "next";
import { CheckoutPage } from "@/components/checkout/CheckoutPage";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Enter your delivery details and choose cash on delivery or bank transfer.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <section className="page-container min-h-[75svh] pb-[var(--section-y-sm)] pt-5 sm:pt-8">
      <Breadcrumbs crumbs={[{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
      <h1 className="display-lg mb-10 mt-6" style={{ ["--fs" as string]: "clamp(2rem, 3.6vw, 3.2rem)" }}>
        Checkout
      </h1>
      <CheckoutPage />
    </section>
  );
}
