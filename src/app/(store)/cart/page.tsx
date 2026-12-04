import type { Metadata } from "next";
import { CartPage } from "@/components/cart/CartPage";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review the toys in your cart, apply a coupon and check out.",
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <section className="page-container min-h-[100svh] pb-[var(--section-y-sm)] pt-5 sm:pt-8">
      <Breadcrumbs crumbs={[{ label: "Home", href: "/" }, { label: "Cart" }]} />
      <h1 className="display-lg mb-10 mt-6" style={{ ["--fs" as string]: "clamp(2rem, 3.6vw, 3.2rem)" }}>
        Your cart
      </h1>
      <CartPage />
    </section>
  );
}
