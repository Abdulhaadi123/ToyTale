import type { Metadata } from "next";
import { Clock, Mail, MessageCircle, PackageSearch, RotateCcw, Truck } from "lucide-react";
import { publicEmail, whatsappLinkFor } from "@/data/settings";
import { isBackendConfigured } from "@/server/firebase/config";
import { getSettings } from "@/server/settings";
import { ContactForm } from "@/components/pages/ContactForm";
import { PageIntro } from "@/components/shop/PageIntro";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Ask about a toy, a gift, an order or delivery. We read every message.",
  alternates: { canonical: "/contact" },
};

const HELP = [
  { href: "/track-order", icon: PackageSearch, label: "Track an order" },
  { href: "/shipping", icon: Truck, label: "Shipping & delivery" },
  { href: "/returns", icon: RotateCcw, label: "Returns & refunds" },
] as const;

export default async function ContactPage() {
  const settings = await getSettings();
  const wa = whatsappLinkFor(settings);
  // a live shop that has not set its own email yet shows none: the form below is how people reach the owner
  const email = publicEmail(settings, isBackendConfigured());
  return (
    <>
      <PageIntro eyebrow="We are here to help" title="Contact us" intro="A question about a toy, a gift idea or an order? Write to us and a real person will read it." crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
      <section className="page-container section-y-sm grid gap-14 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-20">
        <div className="min-w-0">
          <ContactForm />
        </div>
        <div className="space-y-6">
          <div className="rounded-[2rem] bg-bone p-7 shadow-paper ring-1 ring-ink/5">
            <h2 className="display-sm">Reach us directly</h2>
            <ul className="mt-5 space-y-4 text-[0.97rem]">
              {email && (
                <li className="flex items-start gap-3.5">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-clay" />
                  <span>
                    <a href={`mailto:${email}`} className="font-semibold underline underline-offset-4">
                      {email}
                    </a>
                  </span>
                </li>
              )}
              <li className="flex items-start gap-3.5">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-clay" />
                <span>{settings.hours}</span>
              </li>
              {wa && (
                <li className="flex items-start gap-3.5">
                  <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-clay" />
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
                    Chat on WhatsApp
                  </a>
                </li>
              )}
            </ul>
          </div>
          <div className="rounded-[2rem] bg-bone p-7 shadow-paper ring-1 ring-ink/5">
            <h2 className="display-sm">Quick answers</h2>
            <ul className="mt-5 space-y-2">
              {HELP.map(({ href, icon: Icon, label }) => (
                <li key={href}>
                  <TLink href={href} className="flex items-center gap-3.5 rounded-2xl p-3 font-display font-bold transition-colors hover:bg-ink/6">
                    <Icon className="h-5 w-5 text-sage-deep" /> {label}
                  </TLink>
                </li>
              ))}
              <li>
                <TLink href="/faq" className="flex items-center gap-3.5 rounded-2xl p-3 font-display font-bold transition-colors hover:bg-ink/6">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-sage-deep text-[0.7rem] text-bone">?</span> Frequently asked questions
                </TLink>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
