import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { STORIES } from "@/data/stories";
import { toyById } from "@/data/toys";
import { SHAPE_CLASS } from "@/lib/shapes";
import { PageHero } from "@/components/ui/PageHero";
import { HeroCluster } from "@/components/ui/HeroCluster";
import { Button } from "@/components/ui/Button";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "Stories — play guides & short essays",
  description:
    "Things to try on the floor, and a few things to think about while you're down there: play guides for every ToyTale toy, plus short essays on open-ended play.",
  alternates: { canonical: "/stories" },
};

export default function StoriesPage() {
  const [lead, ...rest] = STORIES;
  const leadToy = toyById(lead.toyIds[0]);

  return (
    <div className="bg-paper pb-[var(--section-y)]">
      <PageHero
        art={<HeroCluster ids={["rainbow-stacker", "wooden-rocket", "coding-bot"]} />}
        eyebrow="Blog · play guides & short essays"
        title="Stories"
        intro="Things to try on the floor, and a few things to think about while you're down there."
      />

      {/* lead story */}
      <section className="page-container">
        <div
          className="grid items-center gap-10 overflow-hidden rounded-[3rem] p-8 shadow-lift sm:p-14 lg:grid-cols-[1.1fr_0.9fr]"
          style={{ backgroundColor: lead.tintHex }}
          data-reveal
        >
          <div>
            <p className="eyebrow text-ink/65">Story No. {lead.no} · {lead.readMins} min read</p>
            <h2 className="display-lg mt-4">{lead.title}</h2>
            <p className="story-voice mt-5 text-[1.7rem] leading-snug">{lead.dek}</p>
            <p className="eyebrow mt-6 text-ink/65">{lead.kicker}</p>
            <div className="mt-8">
              <Button href={`/stories/${lead.slug}`} variant="ink" data-cursor="Read">
                Read this story
              </Button>
            </div>
          </div>
          {leadToy && (
            <div className={`relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden border-[6px] border-bone shadow-lift ${SHAPE_CLASS[lead.shape]}`} style={{ backgroundColor: leadToy.tintHex }}>
              <Image src={leadToy.image} alt={`${leadToy.name}, photographed`} fill sizes="(min-width: 1024px) 24rem, 80vw" loading="eager" fetchPriority="high" className="object-cover mix-blend-multiply" />
            </div>
          )}
        </div>
      </section>

      {/* the rest */}
      <section className="page-container mt-[var(--section-y-sm)]" aria-label="More stories">
        <ul className="divide-y divide-ink/12 border-y border-ink/12">
          {rest.map((s) => {
            const t = toyById(s.toyIds[0]);
            return (
              <li key={s.slug} data-reveal>
                <TLink
                  href={`/stories/${s.slug}`}
                  className="group grid items-center gap-x-8 gap-y-3 py-8 sm:grid-cols-[5rem_1fr_auto]"
                  data-cursor="Read"
                >
                  <span className="font-display text-5xl font-extrabold leading-none text-ink/25 transition-colors group-hover:text-clay" style={{ fontStretch: "80%" }}>
                    {s.no}
                  </span>
                  <span>
                    <span className="eyebrow block text-ink-soft">{s.kicker} · {s.readMins} min</span>
                    <span className="display-md mt-2 block transition-transform duration-500 ease-out-expo group-hover:translate-x-2">{s.title}</span>
                    <span className="mt-2 block max-w-2xl text-ink-soft">{s.dek}</span>
                  </span>
                  <span className="flex items-center gap-4">
                    {t && (
                      <span className={`relative hidden h-24 w-24 overflow-hidden sm:block ${SHAPE_CLASS[s.shape]}`} style={{ backgroundColor: s.tintHex }}>
                        <Image src={t.image} alt="" fill sizes="96px" className="object-cover mix-blend-multiply" />
                      </span>
                    )}
                    <ArrowUpRight className="h-7 w-7 text-ink/40 transition-all duration-500 ease-spring group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-ink" />
                  </span>
                </TLink>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
