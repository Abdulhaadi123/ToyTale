import type { Metadata } from "next";
import { PolicyFromContent } from "@/components/shop/PolicyFromContent";

export const metadata: Metadata = {
  title: "Terms & conditions",
  description: "The terms that apply when you use ToyTale and place an order.",
  alternates: { canonical: "/terms" },
};

export default function Page() {
  return <PolicyFromContent id="terms" crumb="Terms & conditions" eyebrow="The small print" title="Terms & conditions" />;
}
