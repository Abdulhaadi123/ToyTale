import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { contentTokens, fillFaq } from "@/data/content";
import { plainText } from "@/lib/richtext";
import { getContent } from "@/server/content";
import { isBackendConfigured } from "@/server/firebase/config";
import { getSettings } from "@/server/settings";
import { RichText } from "@/components/ui/RichText";
import { PageIntro } from "@/components/shop/PageIntro";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "How ordering, payment, delivery, returns and tracking work at ToyTale, plus what to know about ages, materials and safety.",
  alternates: { canonical: "/faq" },
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

export default async function FaqPage() {
  const [settings, content] = await Promise.all([getSettings(), getContent()]);
  const FAQ_GROUPS = fillFaq(content.faq, contentTokens(settings, isBackendConfigured()));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_GROUPS.flatMap((g) => g.items).map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: plainText(i.a) } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageIntro eyebrow="Help centre" title="Frequently asked questions" intro="Plain answers about ordering, delivery, returns and the toys. If you cannot find yours, ask us." crumbs={[{ label: "Home", href: "/" }, { label: "FAQ" }]} />
      <section className="page-container section-y-sm grid gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-20">
        <nav aria-label="Question groups" className="hidden lg:block">
          <ul className="sticky top-[calc(var(--chrome-offset)+0.75rem)] space-y-2.5 font-display font-bold">
            {FAQ_GROUPS.map((g) => (
              <li key={g.title}>
                <a href={`#${slug(g.title)}`} className="underline-offset-4 hover:underline">
                  {g.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-16">
          {FAQ_GROUPS.map((g) => (
            <section key={g.title} id={slug(g.title)} className="scroll-mt-40" aria-labelledby={`${slug(g.title)}-h`}>
              <h2 id={`${slug(g.title)}-h`} className="display-sm">
                {g.title}
              </h2>
              <div className="mt-5 divide-y divide-ink/12 border-y border-ink/12">
                {g.items.map((item) => (
                  <details key={item.q} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-[1.1rem] font-bold leading-snug marker:hidden [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-bone transition-transform duration-300 ease-spring group-open:rotate-45">
                        <Plus className="h-4 w-4" strokeWidth={3} />
                      </span>
                    </summary>
                    <div className="max-w-[62ch] space-y-3 pb-6 text-[1.02rem] leading-relaxed text-ink/80 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6">
                      <RichText text={item.a} />
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
          <section className="rounded-[2rem] bg-mustard p-8 sm:p-10">
            <h2 className="display-sm">Still wondering?</h2>
            <p className="mt-3 max-w-[48ch] text-ink/80">Ask us and a real person will read it. You can also track an order or read our policies.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <TLink href="/contact" className="inline-flex h-12 items-center rounded-full bg-ink px-7 font-display font-bold text-bone transition-transform hover:scale-105">
                Contact us
              </TLink>
              <TLink href="/track-order" className="inline-flex h-12 items-center rounded-full px-7 font-display font-bold ring-2 ring-ink/30 hover:bg-ink hover:text-bone">
                Track an order
              </TLink>
            </div>
          </section>
        </div>
      </section>
    </>
  );
}
