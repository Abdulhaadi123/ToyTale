import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <section className="page-container pb-[var(--section-y-sm)] pt-5 sm:pt-8">
      <Breadcrumbs crumbs={[{ label: "Home", href: "/" }, { label: "My account" }]} className="mb-8" />
      {children}
    </section>
  );
}
