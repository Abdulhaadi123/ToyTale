import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { FAQ_GROUPS } from "@/data/faq";
import { PageHero } from "@/components/ui/PageHero";
import { HeroCluster } from "@/components/ui/HeroCluster";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Questions — plainly answered",
  description:
    "How the Toy Box works, what the age chapters mean, how we talk about materials and safety, and what isn't live yet.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <div className="bg-paper pb-36">
      <PageHero
        art={<HeroCluster ids={["coding-bot", "sensory-cube", "circuit-lab"]} />}
        eyebrow="FAQ · plainly answered"
        title="Questions"
        intro="If the answer is “not yet”, we say so."
      />

      <div className="mx-auto grid max-w-[1500px] gap-16 px-5 sm:px-10 lg:grid-cols-[16rem_1fr] lg:gap-24">
        <nav aria-label="Question groups" className="hidden lg:block">
          <ul className="sticky top-32 space-y-3 font-display text-lg font-bold">
            {FAQ_GROUPS.map((g) => (
              <li key={g.title}>
                <a href={`#${g.title.toLowerCase().replace(/[^a-z]+/g, "-")}`} className="underline-offset-4 hover:underline">
                  {g.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-20">
          {FAQ_GROUPS.map((g) => (
            <section key={g.title} id={g.title.toLowerCase().replace(/[^a-z]+/g, "-")} className="scroll-mt-32">
              <h2 className="display-md" data-reveal>
                {g.title}
              </h2>
              <div className="mt-6 divide-y divide-ink/12 border-y border-ink/12" data-reveal>
                {g.items.map((item) => (
                  <details key={item.q} className="group py-1">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-[1.25rem] font-bold leading-snug marker:hidden [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-bone transition-transform duration-300 ease-spring group-open:rotate-45">
                        <Plus className="h-4 w-4" strokeWidth={3} />
                      </span>
                    </summary>
                    <p className="max-w-2xl pb-6 text-[1.1rem] leading-relaxed text-ink/80">{item.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}

          <section className="rounded-[2.6rem] bg-mustard p-9 sm:p-12" data-reveal>
            <h2 className="display-md">Still wondering?</h2>
            <p className="story-voice mt-3 max-w-lg text-[1.6rem] leading-snug">Ask us. A real person will read it.</p>
            <div className="mt-6">
              <Button href="/contact" variant="ink">
                Say hello
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
