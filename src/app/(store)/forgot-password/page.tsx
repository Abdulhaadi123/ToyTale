import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/account/AuthForms";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata: Metadata = { title: "Forgot password", description: "Reset your ToyTale password.", robots: { index: false, follow: true } };

export default function Page() {
  return (
    <section className="page-container pb-[var(--section-y-sm)] pt-5 sm:pt-8">
      <Breadcrumbs crumbs={[{ label: "Home", href: "/" }, { label: "Forgot password" }]} className="mb-8" />
      <Suspense fallback={<div className="mx-auto h-[28rem] max-w-5xl animate-pulse rounded-[2.4rem] bg-ink/6" aria-busy="true" />}>
        <ForgotPasswordForm />
      </Suspense>
    </section>
  );
}
