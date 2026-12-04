import type { Metadata } from "next";
import Image from "next/image";
import { AGE_CHAPTERS, TOY_CATALOG, toyById } from "@/data/toys";
import { HONESTY_NOTE, PRINCIPLES } from "@/data/brand";
import { ArrowRight, Brush, GraduationCap, Sparkles, Sprout } from "lucide-react";
import { SHAPE_CLASS } from "@/lib/shapes";
import { PageHero } from "@/components/ui/PageHero";
import { HeroCluster } from "@/components/ui/HeroCluster";
import { Button } from "@/components/ui/Button";
import { Marquee } from "@/components/ui/Marquee";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "About ToyTale",
  description:
    "ToyTale is an online toy store built on one idea: a toy is an opening line, and the child writes the rest. Learn how we choose toys for imagination, learning, creativity and childhood development.",
  alternates: { canonical: "/about" },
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

const COLLECTION_FOR: Record<string, string> = { "0-3": "the-littles", "3-8": "the-builders", "8+": "the-inventors" };

const PILLARS = [
  {
    icon: Sparkles,
    title: "Imagination",
    text: "An open-ended toy leaves room for a child's own ideas. The same set of arches can be a bridge, a bed for a bear or the moon, and nobody has to press a button to begin.",
    href: "/category/pretend-play",
    cta: "Shop pretend play",
    tint: "#f5dc9a",
  },
  {
    icon: GraduationCap,
    title: "Learning",
    text: "We look for toys that turn big ideas such as counting, cause and effect or how a circuit works into something a child can hold, test and try again.",
    href: "/category/educational-toys",
    cta: "Shop educational toys",
    tint: "#cfe0ee",
  },
  {
    icon: Brush,
    title: "Creativity",
    text: "Paint, clay, music and building all say the same thing: make something that was not there before. We choose tools that are simple enough to start and rich enough to keep going.",
    href: "/category/creative-art-toys",
    cta: "Shop creative toys",
    tint: "#f1c1b0",
  },
  {
    icon: Sprout,
    title: "Childhood development",
    text: "Play is how children practise grasping, balancing, sharing and talking. We describe what a toy makes room for, such as fine motor skills or problem solving, and we never promise outcomes.",
    href: "/category/learning-development",
    cta: "Shop development toys",
    tint: "#bcd3c2",
  },
] as const;

export default function AboutPage() {
  const rollo = toyById("coding-bot")!;

  return (
    <div className="bg-paper">
      <PageHero
        art={<HeroCluster ids={["sensory-cube", "rainbow-stacker", "wooden-rocket"]} />}
        eyebrow="About ToyTale"
        title="Toys that start the story."
        titleClassName="!text-[clamp(2.8rem,8.4vw,8rem)] max-w-[12ch]"
        intro="ToyTale is an online toy store built on one idea: a toy is an opening line, and the child writes the rest."
      >
        <div className="mt-10 flex flex-wrap gap-4" data-reveal data-reveal-delay="0.3">
          <Button href="/shop">Shop the toys</Button>
          <Button href="/story" variant="ghost">
            Read the storybook
          </Button>
        </div>
      </PageHero>

      <div className="border-y border-ink/10 py-6">
        <Marquee
          items={["Ages 0–3", "Ages 3–8", "Ages 8+", "Wooden", "Tactile", "Screen-free"]}
          duration={50}
          className="font-display text-[clamp(1.8rem,4vw,3.4rem)] font-extrabold"
        />
      </div>

      {/* manifesto */}
      <section className="section-y">
        <div className="page-container space-y-24 sm:space-y-32">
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

      {/* what we care about */}
      <section className="section-y-sm bg-paper-deep">
        <div className="page-container">
          <p className="eyebrow text-ink-soft" data-reveal>
            What we care about
          </p>
          <h2 className="display-xl mt-4 max-w-[15ch]" data-reveal="lines">
            Four things a good toy makes room for.
          </h2>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:gap-6" data-reveal="stagger">
            {PILLARS.map(({ icon: Icon, title, text, href, cta, tint }) => (
              <li key={title} className="flex flex-col rounded-[2.2rem] p-8 shadow-paper ring-1 ring-ink/5 sm:p-10" style={{ backgroundColor: tint }}>
                <span className="grid h-14 w-14 place-items-center rounded-full bg-bone shadow-paper">
                  <Icon className="h-7 w-7 text-clay" />
                </span>
                <h3 className="display-md mt-7">{title}</h3>
                <p className="mt-4 flex-1 text-[1.02rem] leading-relaxed text-ink/80">{text}</p>
                <TLink href={href} className="group mt-7 inline-flex items-center gap-2 font-display font-bold underline-offset-4 hover:underline">
                  {cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </TLink>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* three chapters of childhood */}
      <section className="section-y bg-bone">
        <div className="page-container">
          <p className="eyebrow text-ink-soft" data-reveal>
            The shape of the shop
          </p>
          <h2 className="display-xl mt-4 max-w-[13ch]" data-reveal="lines">
            Three chapters of childhood.
          </h2>
          <div className="mt-14 space-y-6 lg:space-y-8">
            {AGE_CHAPTERS.map((c) => {
              const members = TOY_CATALOG.filter((t) => t.ageGroup === c.id);
              return (
                <section
                  key={c.id}
                  className="grid gap-10 rounded-[3rem] p-8 shadow-lift sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:gap-14"
                  style={{ backgroundColor: c.tintHex }}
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
                    <div>
                      <p className="max-w-lg text-[1.1rem] leading-relaxed text-ink/80">{c.description}</p>
                      <TLink href={`/collections/${COLLECTION_FOR[c.id]}`} className="group mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 font-display font-bold text-bone transition-transform hover:scale-105">
                        Shop {c.collection} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </TLink>
                    </div>
                  </div>
                  <ul className="flex flex-wrap content-center items-center justify-start gap-5 lg:justify-end">
                    {members.map((t) => (
                      <li key={t.id}>
                        <TLink href={`/product/${t.slug}`} className="group block w-40 text-center">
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
      <section className="section-y">
        <div className="page-container grid items-center gap-16 lg:grid-cols-2 lg:gap-24">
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

      {/* how we choose */}
      <section className="section-y-sm">
        <div className="page-container grid gap-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-24">
          <div>
            <p className="eyebrow text-ink-soft" data-reveal>
              How we choose
            </p>
            <h2 className="display-lg mt-4 max-w-[12ch]" data-reveal="lines">
              Four questions every toy has to answer.
            </h2>
            <p className="mt-6 max-w-md text-[1.1rem] leading-relaxed text-ink-soft" data-reveal>
              Our shelf is curated, not copied from a supplier list. A toy earns its place by passing these.
            </p>
          </div>
          <ol className="divide-y divide-ink/12 border-y border-ink/12">
            {PRINCIPLES.map((p) => (
              <li key={p.n} className="grid gap-4 py-8 sm:grid-cols-[4rem_1fr]" data-reveal>
                <span className="font-display text-2xl font-extrabold text-clay">{p.n}</span>
                <div>
                  <h3 className="font-display text-xl font-extrabold leading-snug">{p.title}</h3>
                  <p className="mt-2 text-[1.02rem] leading-relaxed text-ink/80">{p.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* promise about promises */}
      <section className="px-[var(--gutter)] pb-[var(--section-y)]">
        <div className="mx-auto max-w-[var(--content-max)] overflow-hidden rounded-[3rem] bg-ink p-9 text-bone sm:p-14" data-reveal>
          <p className="eyebrow text-mustard">A promise about promises</p>
          <h2 className="display-xl mt-4 max-w-[14ch]">No badge we can&rsquo;t back up.</h2>
          <p className="story-voice mt-6 max-w-2xl text-[clamp(1.6rem,2.6vw,2.3rem)] leading-snug text-sky">{HONESTY_NOTE}</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Button href="/shop" variant="mustard">
              Shop the toys
            </Button>
            <Button href="/faq" variant="ghost-light">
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
