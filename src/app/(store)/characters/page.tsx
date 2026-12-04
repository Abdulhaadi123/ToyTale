import type { Metadata } from "next";
import Image from "next/image";
import { AGE_CHAPTERS, TOY_CATALOG } from "@/data/toys";
import { SHAPE_CLASS } from "@/lib/shapes";
import { CastIndex } from "@/components/pages/CastIndex";
import { CharacterQuiz } from "@/components/pages/CharacterQuiz";
import { PageHero } from "@/components/ui/PageHero";
import { HeroCluster } from "@/components/ui/HeroCluster";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "The Cast — six toys, six personalities",
  description:
    "Meet Bow, Cubby, Nova, Sol, Volt and Rollo: the characters behind ToyTale's six toys, each with a personality, a catchphrase and a nemesis.",
  alternates: { canonical: "/characters" },
};

export default function CharactersPage() {
  return (
    <div className="bg-paper pb-[var(--section-y)]">
      <PageHero
        art={<HeroCluster ids={["coding-bot", "circuit-lab", "solar-puzzle"]} />}
        eyebrow="Characters · collections"
        title="The Cast"
        intro="Every toy on the shelf has a personality, a catchphrase and at least one nemesis. Here they all are, mid-argument."
      />

      <div className="page-container">
        <CastIndex />
      </div>

      {/* collections */}
      <div className="page-container mt-[var(--section-y)]">
        <SectionHeader eyebrow="Three collections" title="Who lives where." />
        <div className="mt-14 grid gap-6 lg:grid-cols-3 lg:gap-8" data-reveal="stagger">
          {AGE_CHAPTERS.map((c) => {
            const members = TOY_CATALOG.filter((t) => t.ageGroup === c.id);
            return (
              <section
                key={c.id}
                className="flex flex-col rounded-[2.6rem] p-8 shadow-lift"
                style={{ backgroundColor: c.tintHex }}
              >
                <p className="eyebrow text-ink/65">
                  Collection {c.number} · Ages {c.id}
                </p>
                <h3 className="display-lg mt-3" style={{ fontSize: "clamp(2.4rem, 4vw, 3.6rem)" }}>
                  {c.collection}
                </h3>
                <p className="story-voice mt-2 text-[1.5rem] leading-tight">“{c.quote}”</p>
                <p className="mt-4 text-ink/80">{c.description}</p>
                <ul className="mt-8 space-y-3">
                  {members.map((t) => (
                    <li key={t.id}>
                      <TLink
                        href={`/product/${t.slug}`}
                        className="group flex items-center gap-4 rounded-3xl bg-bone/75 p-3 transition-transform duration-300 ease-spring hover:-translate-y-0.5"
                      >
                        <span
                          className={`relative h-16 w-16 shrink-0 overflow-hidden ${SHAPE_CLASS[t.shape]}`}
                          style={{ backgroundColor: t.tintHex }}
                        >
                          <Image src={t.image} alt="" fill sizes="64px" className="object-cover mix-blend-multiply" />
                        </span>
                        <span>
                          <span className="block font-display text-xl font-extrabold leading-tight">{t.character.name}</span>
                          <span className="story-voice block text-lg leading-tight text-ink-soft">{t.character.role}</span>
                        </span>
                      </TLink>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>

      {/* quiz */}
      <div className="page-container mt-[var(--section-y)]">
        <SectionHeader
          align="center"
          eyebrow="A very unscientific quiz"
          title="Which one are you?"
          intro="Three questions. Answer for your child, or for yourself. We won’t tell."
        />
        <div className="mt-14" data-reveal>
          <CharacterQuiz />
        </div>
      </div>
    </div>
  );
}
