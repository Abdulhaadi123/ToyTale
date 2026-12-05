import type { Metadata } from "next";
import { PolicyFromContent } from "@/components/shop/PolicyFromContent";

export const metadata: Metadata = {
  title: "Returns & refunds",
  description: "How to return a toy or ask for a refund, and what we can and cannot take back.",
  alternates: { canonical: "/returns" },
};

export default function Page() {
  return <PolicyFromContent id="returns" crumb="Returns & refunds" eyebrow="Returns" title="Returns & refunds" />;
}
