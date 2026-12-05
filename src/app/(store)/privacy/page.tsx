import type { Metadata } from "next";
import { PolicyFromContent } from "@/components/shop/PolicyFromContent";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What information ToyTale handles, why, and the choices you have.",
  alternates: { canonical: "/privacy" },
};

export default function Page() {
  return <PolicyFromContent id="privacy" crumb="Privacy policy" eyebrow="Your information" title="Privacy policy" />;
}
