import type { Metadata } from "next";
import Image from "next/image";
import { AGE_CHAPTERS, TOY_CATALOG } from "@/data/toys";
import { SHAPE_CLASS } from "@/lib/shapes";
import { CastIndex } from "@/components/pages/CastIndex";
import { CharacterQuiz } from "@/components/pages/CharacterQuiz";
import { PageHero } from "@/components/ui/PageHero";
import { HeroCluster } from "@/components/ui/HeroCluster";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "The Cast — six toys, six personalities",
  description:
    "Meet Bow, Cubby, Nova, Sol, Volt and Rollo: the characters behind ToyTale's six toys, each with a personality, a catchphrase and a nemesis.",
  alternates: { canonical: "/characters" },
};

export default function CharactersPage() {
  return (
    <div className="bg-paper pb-36">
      <PageHero
        art={<HeroCluster ids={["coding-bot", "circuit-lab", "solar-puzzle"]} />}
        eyebrow="Characters · collections"
        title="The Cast"
        intro="Every toy on the shelf has a personality, a catchphrase and at least one nemesis. Here they all are, mid-argument."
      />

      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <CastIndex />
      </div>

      {/* collections */}
      <div className="mx-auto mt-40 max-w-[1500px] px-5 sm:px-10">
        <p className="eyebrow text-ink-soft" data-reveal>
          Three collections
        </p>
        <h2 className="display-xl mt-4 max-w-[14ch]" data-reveal="lines">
          Who lives where.
        </h2>
        <div className="mt-16 grid gap-6 lg:grid-cols-3" data-reveal="stagger">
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
                        href={`/toys/${t.slug}`}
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
      <div className="mx-auto mt-40 max-w-[1500px] px-5 sm:px-10">
        <p className="eyebrow text-center text-ink-soft" data-reveal>
          A very unscientific quiz
        </p>
        <h2 className="display-xl mx-auto mt-4 max-w-[16ch] text-center" data-reveal="lines">
          Which one are you?
        </h2>
        <p className="story-voice mx-auto mt-5 max-w-xl text-center text-[1.6rem] leading-snug text-ink-soft" data-reveal>
          Three questions. Answer for your child, or for yourself. We won&rsquo;t tell.
        </p>
        <div className="mt-12" data-reveal>
          <CharacterQuiz />
        </div>
      </div>
    </div>
  );
}
