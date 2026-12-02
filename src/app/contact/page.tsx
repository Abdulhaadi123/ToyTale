import type { Metadata } from "next";
import { ContactForm } from "@/components/pages/ContactForm";
import { PageHero } from "@/components/ui/PageHero";
import { HeroCluster } from "@/components/ui/HeroCluster";
import { HandNote } from "@/components/ui/HandNote";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "Say hello",
  description: "Ask about a toy, a gift, or anything else. A real person will read it.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="bg-paper pb-36">
      <PageHero
        art={<HeroCluster ids={["rainbow-stacker", "solar-puzzle", "wooden-rocket"]} />}
        eyebrow="Contact"
        title="Say hello"
        intro="A question, a gift idea, a first line you want to share. Write it here."
      />
      <div className="mx-auto grid max-w-[1500px] gap-16 px-5 sm:px-10 lg:grid-cols-[1.3fr_1fr] lg:gap-24">
        <div data-reveal>
          <ContactForm />
        </div>
        <aside className="space-y-10 lg:pt-4">
          <div data-reveal>
            <p className="eyebrow text-ink-soft">Good things to write about</p>
            <ul className="story-voice mt-4 space-y-2 text-[1.6rem] leading-tight">
              <li>Which toy for a three-year-old who loves stacking?</li>
              <li>A gift for two siblings, five years apart.</li>
              <li>Something you&rsquo;d like to see on the shelf.</li>
            </ul>
          </div>
          <div className="rounded-[2rem] bg-bone p-7 shadow-paper" data-reveal>
            <p className="eyebrow text-ink-soft">Before you write</p>
            <p className="mt-3 leading-relaxed text-ink/80">
              Shipping, returns and checkout aren&rsquo;t live yet. The{" "}
              <TLink href="/faq" className="font-bold underline underline-offset-4">
                questions page
              </TLink>{" "}
              says exactly what we can and can&rsquo;t tell you today.
            </p>
          </div>
          <div className="hidden lg:block" data-reveal>
            <HandNote arrow="down-left" arrowClassName="ml-4">
              we read every one
            </HandNote>
          </div>
        </aside>
      </div>
    </div>
  );
}
