import type { Metadata } from "next";
import { PolicyFromContent } from "@/components/shop/PolicyFromContent";

export const metadata: Metadata = {
  title: "Shipping & delivery",
  description: "Delivery options, charges and times across Pakistan, and how cash on delivery and bank transfer work.",
  alternates: { canonical: "/shipping" },
};

export default function Page() {
  return <PolicyFromContent id="shipping" crumb="Shipping & delivery" eyebrow="Delivery" title="Shipping & delivery" />;
}
