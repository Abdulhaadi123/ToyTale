import { Check, Package, Sparkles, Wrench } from "lucide-react";
import { PURPOSES, SKILLS, type ProductDetail } from "@/data/catalog";
import { bankTransferEnabled, standardDelivery } from "@/data/settings";
import { isBackendConfigured } from "@/server/firebase/config";
import { getSettings } from "@/server/settings";
import { Accordion } from "@/components/ui/Accordion";
import { TLink } from "@/components/shell/Transition";

/**
 * The reading part of a product page: what it is, what comes in the box, the facts, and the
 * practical answers (delivery, returns, safety). A server component, so it is all in the HTML.
 */
export async function ProductDetails({ product }: { product: Pick<ProductDetail, "description" | "highlights" | "box" | "specs" | "care" | "skills" | "purposes" | "ageLabel"> }) {
  const settings = await getSettings();
  const express = settings.delivery.find((d) => d.id === "express");
  const bank = bankTransferEnabled(settings, isBackendConfigured());
  const skills = product.skills.map((id) => SKILLS.find((s) => s.id === id)?.label).filter(Boolean);
  const purposes = product.purposes.map((id) => PURPOSES.find((s) => s.id === id)?.label).filter(Boolean);
  return (
    <section className="bg-bone section-y-sm" aria-labelledby="details-title">
      <div className="page-container grid gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-20">
        <div className="min-w-0">
          <p className="eyebrow mb-4 text-ink-soft">The details</p>
          <h2 id="details-title" className="display-md">About this toy</h2>
          <p className="body-lg mt-6 max-w-[62ch] text-ink/85">{product.description}</p>

          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {product.highlights.map((h) => (
              <li key={h} className="flex items-start gap-3 rounded-2xl bg-paper p-4 text-[0.95rem] leading-snug shadow-paper">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-sage-deep" strokeWidth={2.6} />
                {h}
              </li>
            ))}
          </ul>

          <div className="mt-12 grid gap-8 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2.5 font-display text-lg font-extrabold">
                <Package className="h-5 w-5 text-clay" /> What&rsquo;s in the box
              </h3>
              <ul className="mt-4 space-y-2.5 text-[0.95rem] leading-snug text-ink/85">
                {product.box.map((b) => (
                  <li key={b} className="flex gap-3">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-clay" />
                    {b}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="flex items-center gap-2.5 font-display text-lg font-extrabold">
                <Sparkles className="h-5 w-5 text-clay" /> What it makes room for
              </h3>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Skills">
                {[...skills, ...purposes].map((s) => (
                  <li key={s} className="rounded-full bg-ink/7 px-3.5 py-1.5 text-sm font-semibold">
                    {s}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm leading-relaxed text-ink-soft">Things this toy invites, not promises about what a child will learn.</p>
            </div>
          </div>

          <div className="mt-12 flex items-start gap-3 rounded-2xl bg-ink/5 p-5 text-[0.95rem] leading-relaxed">
            <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-ink-soft" />
            <p>
              <strong className="font-display font-bold">Care.</strong> {product.care}
            </p>
          </div>
        </div>

        <div className="min-w-0">
          <h3 className="font-display text-xl font-extrabold">Specifications</h3>
          <dl className="mt-5 overflow-hidden rounded-[1.5rem] bg-paper shadow-paper ring-1 ring-ink/5">
            {product.specs.map((s, i) => (
              <div key={s.label} className={`grid grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] gap-4 px-5 py-3.5 text-[0.93rem] ${i % 2 ? "bg-ink/[0.035]" : ""}`}>
                <dt className="text-ink-soft">{s.label}</dt>
                <dd className="font-semibold">{s.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-10">
            <Accordion title="Delivery &amp; payment" defaultOpen>
              <p>
                We deliver across Pakistan in {standardDelivery(settings).eta}{express ? `, with express delivery in ${settings.expressCities.length ? "major cities" : "selected cities"}` : ""}. {settings.freeShippingThreshold > 0 ? `Delivery is free over Rs ${settings.freeShippingThreshold.toLocaleString("en-PK")}. ` : ""}Pay by cash on delivery{bank ? " or by bank transfer" : ""}.{" "}
                <TLink href="/shipping" className="font-bold underline underline-offset-4">
                  Delivery details
                </TLink>
              </p>
            </Accordion>
            <Accordion title="Returns &amp; refunds">
              <p>
                Unused toys in their original box can be returned within {settings.returnWindowDays} days of delivery.{" "}
                <TLink href="/returns" className="font-bold underline underline-offset-4">
                  Read the returns policy
                </TLink>
              </p>
            </Accordion>
            <Accordion title="Age &amp; safety guidance">
              <p>
                The age shown (ages {product.ageLabel}) is guidance, and you know your child best. Always supervise play, especially with small parts, and keep packaging away from babies. We only publish a safety standard or certification for a toy when we hold the paperwork for it.
              </p>
            </Accordion>
          </div>
        </div>
      </div>
    </section>
  );
}
