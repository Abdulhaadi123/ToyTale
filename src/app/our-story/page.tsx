import type { Metadata } from "next";
import Image from "next/image";
import { AGE_CHAPTERS, TOY_CATALOG, toyById } from "@/data/toys";
import { HONESTY_NOTE } from "@/data/brand";
import { SHAPE_CLASS } from "@/lib/shapes";
import { PageHero } from "@/components/ui/PageHero";
import { HeroCluster } from "@/components/ui/HeroCluster";
import { Button } from "@/components/ui/Button";
import { Marquee } from "@/components/ui/Marquee";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "Our Story — we make the first line",
  description:
    "ToyTale is built on one idea: a toy is an opening line, and the child writes the rest. Here's what that means for the toys we choose and the way we talk about them.",
  alternates: { canonical: "/our-story" },
};

const MANIFESTO = [
  {
    big: "A toy is an opening line.",
    small: "It starts a sentence and trusts the child to finish it. The arch becomes a bridge, a bed for a bear, a moon.",
  },
  {
    big: "The floor is the page.",
    small: "The rug is a launchpad. The sofa is the moon. Nothing needs a screen, and nothing needs charging to begin.",
  },
  {
    big: "The grown-up gets a turn.",
    small: "The best play happens side by side. So we choose toys with room for two, and a reason to sit down.",
  },
];

export default function OurStoryPage() {
  const rollo = toyById("coding-bot")!;

  return (
    <div className="bg-paper">
      <PageHero
        art={<HeroCluster ids={["sensory-cube", "rainbow-stacker", "wooden-rocket"]} />}
        eyebrow="Our story"
        title="We make the first line."
        titleClassName="!text-[clamp(3.2rem,11vw,10.5rem)] max-w-[10ch]"
        intro="ToyTale is a small idea with a very large floor: toys that start the story, and children who finish it."
      />

      <div className="border-y border-ink/10 py-6">
        <Marquee
          items={["Ages 0–3", "Ages 3–8", "Ages 8+", "Wooden", "Tactile", "Screen-free"]}
          duration={50}
          className="font-display text-[clamp(1.8rem,4vw,3.4rem)] font-extrabold"
        />
      </div>

      {/* manifesto */}
      <section className="px-5 py-28 sm:px-10 sm:py-40">
        <div className="mx-auto max-w-[1500px] space-y-24 sm:space-y-40">
          {MANIFESTO.map((m, i) => (
            <div key={m.big} className="grid gap-6 lg:grid-cols-[14rem_1fr] lg:gap-16">
              <p className="eyebrow text-clay-deep lg:pt-6" data-reveal>
                Idea {String(i + 1).padStart(2, "0")}
              </p>
              <div>
                <h2 className="display-xl max-w-[14ch]" data-reveal="lines">
                  {m.big}
                </h2>
                <p className="story-voice mt-6 max-w-2xl text-[clamp(1.5rem,2.4vw,2.1rem)] leading-snug text-ink-soft" data-reveal>
                  {m.small}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* three chapters of childhood */}
      <section className="bg-bone px-5 pb-32 pt-28 sm:px-10 sm:pt-36">
        <div className="mx-auto max-w-[1500px]">
          <p className="eyebrow text-ink-soft" data-reveal>
            The shape of the shop
          </p>
          <h2 className="display-xl mt-4 max-w-[13ch]" data-reveal="lines">
            Three chapters of childhood.
          </h2>
          <div className="mt-16 space-y-6">
            {AGE_CHAPTERS.map((c, i) => {
              const members = TOY_CATALOG.filter((t) => t.ageGroup === c.id);
              return (
                <section
                  key={c.id}
                  className="sticky grid min-h-[26rem] gap-10 rounded-[3rem] p-8 shadow-lift sm:p-14 lg:grid-cols-[1.2fr_1fr]"
                  style={{ top: `${6.2 + i * 1.3}rem`, backgroundColor: c.tintHex }}
                >
                  <div className="flex flex-col justify-between gap-8">
                    <div>
                      <p className="eyebrow text-ink/65">
                        Chapter {c.number} · {c.kicker}
                      </p>
                      <h3 className="display-xl mt-3" style={{ fontSize: "clamp(2.8rem, 6.5vw, 6rem)" }}>
                        {c.collection}
                      </h3>
                      <p className="story-voice mt-3 text-[1.9rem] leading-tight">{c.title}</p>
                    </div>
                    <p className="max-w-lg text-[1.1rem] leading-relaxed text-ink/80">{c.description}</p>
                  </div>
                  <ul className="flex flex-wrap content-center items-center justify-start gap-5 lg:justify-end">
                    {members.map((t) => (
                      <li key={t.id}>
                        <TLink href={`/toys/${t.slug}`} className="group block w-40 text-center">
                          <span className={`relative mx-auto block aspect-square w-36 overflow-hidden border-[5px] border-bone shadow-lift transition-transform duration-500 ease-spring group-hover:-translate-y-1 group-hover:rotate-2 ${SHAPE_CLASS[t.shape]}`} style={{ backgroundColor: t.tintHex }}>
                            <Image src={t.image} alt="" fill sizes="150px" className="object-cover mix-blend-multiply" />
                          </span>
                          <span className="mt-3 block font-display text-xl font-extrabold">{t.character.name}</span>
                          <span className="story-voice block text-lg leading-tight text-ink/70">{t.character.role}</span>
                        </TLink>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      </section>

      {/* how a toy becomes a character */}
      <section className="px-5 py-28 sm:px-10 sm:py-40">
        <div className="mx-auto grid max-w-[1500px] items-center gap-16 lg:grid-cols-2 lg:gap-24">
          <div>
            <p className="eyebrow text-ink-soft" data-reveal>
              How a toy becomes a character
            </p>
            <h2 className="display-lg mt-4 max-w-[14ch]" data-reveal="lines">
              A name, a job, a catchphrase and a nemesis.
            </h2>
            <p className="mt-6 max-w-lg text-[1.15rem] leading-relaxed text-ink-soft" data-reveal>
              Before a toy gets its own page it gets a personality. It&rsquo;s a small trick: a toy you can describe in one sentence is a toy that&rsquo;s easier to play with, easier to remember at bedtime, and much easier to argue about.
            </p>
            <p className="mt-4 max-w-lg text-ink-soft" data-reveal>
              The characters are our storytelling, not product claims. They never stand in for facts about a toy.
            </p>
            <div className="mt-8" data-reveal>
              <Button href="/characters">Meet the whole cast</Button>
            </div>
          </div>

          <div
            className="-rotate-1 rounded-[2.4rem] p-8 shadow-lift sm:p-10"
            style={{ backgroundColor: rollo.tintHex }}
            data-reveal="scale"
          >
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="eyebrow text-ink/65">Character sheet · No. {rollo.no}</p>
                <p className="display-lg mt-2" style={{ fontSize: "clamp(3rem,6vw,5rem)" }}>
                  {rollo.character.name}
                </p>
              </div>
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-bone">
                <Image src={rollo.image} alt="" fill sizes="96px" className="object-cover" />
              </div>
            </div>
            <dl className="mt-6 divide-y divide-ink/15 border-y border-ink/15">
              {[
                ["Job", rollo.character.role],
                ["Catchphrase", `“${rollo.character.catchphrase}”`],
                ["Loves", rollo.character.likes],
                ["Nemesis", rollo.character.nemesis],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7rem_1fr] gap-4 py-3">
                  <dt className="eyebrow pt-1 text-ink/65">{k}</dt>
                  <dd className="font-display text-lg font-bold leading-snug">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* promise about promises */}
      <section className="px-5 pb-36 sm:px-10">
        <div className="mx-auto max-w-[1500px] overflow-hidden rounded-[3rem] bg-ink p-9 text-bone sm:p-16" data-reveal>
          <p className="eyebrow text-mustard">A promise about promises</p>
          <h2 className="display-xl mt-4 max-w-[14ch]">No badge we can&rsquo;t back up.</h2>
          <p className="story-voice mt-6 max-w-2xl text-[clamp(1.6rem,2.6vw,2.3rem)] leading-snug text-sky">{HONESTY_NOTE}</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Button href="/faq" variant="mustard">
              Read the questions
            </Button>
            <Button href="/contact" variant="ghost-light">
              Ask us something
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
