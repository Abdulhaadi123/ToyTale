import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  TOY_CATALOG,
  chapterById,
  neighbourToys,
  toyBySlug,
  toysByAge,
} from "@/data/toys";
import { SHAPE_CLASS } from "@/lib/shapes";
import { ToyHeroStage } from "@/components/pages/ToyHeroStage";
import { PriceAndAdd } from "@/components/pages/PriceAndAdd";
import { AnnotatedPhoto } from "@/components/ui/AnnotatedPhoto";
import { ToyCard } from "@/components/ui/ToyCard";
import { TLink } from "@/components/shell/Transition";
import { HandNote } from "@/components/ui/HandNote";

export const dynamicParams = false;

export function generateStaticParams() {
  return TOY_CATALOG.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const toy = toyBySlug(slug);
  if (!toy) return {};
  const title = `${toy.name}: meet ${toy.character.name}`;
  return {
    title,
    description: `${toy.storyLine} For ages ${toy.ageLabel}.`,
    alternates: { canonical: `/toys/${toy.slug}` },
    openGraph: {
      title,
      description: toy.storyLine,
      images: [{ url: toy.image, width: 1024, height: 1024, alt: toy.name }],
    },
  };
}

export default async function ToyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const toy = toyBySlug(slug);
  if (!toy) notFound();

  const chapter = chapterById(toy.ageGroup);
  const { prev, next } = neighbourToys(toy.id);
  const siblings = toysByAge(toy.ageGroup).filter((t) => t.id !== toy.id);
  const more = [...siblings, ...TOY_CATALOG.filter((t) => t.ageGroup !== toy.ageGroup)].slice(0, 3);
  const c = toy.character;

  return (
    <article>
      {/* ---------------------------------------------------------------- hero */}
      <section className="bg-paper px-5 pb-24 pt-32 sm:px-10 sm:pt-40">
        <div className="mx-auto grid max-w-[1500px] items-center gap-14 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
          <div>
            <nav aria-label="Breadcrumb" className="text-sm text-ink-soft" data-reveal>
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <TLink href="/toys" className="underline-offset-4 hover:underline">
                    The Shelf
                  </TLink>
                </li>
                <li aria-hidden="true">/</li>
                <li>{chapter.collection}</li>
                <li aria-hidden="true">/</li>
                <li className="font-bold text-ink" aria-current="page">
                  {c.name}
                </li>
              </ol>
            </nav>
            <p className="eyebrow mt-8" style={{ color: toy.accentHex }} data-reveal>
              No. {toy.no} · {chapter.kicker}
            </p>
            <h1
              className="display-xl mt-4"
              style={{ fontSize: "clamp(2.6rem, 6.2vw, 6rem)" }}
              data-reveal="lines"
            >
              {toy.name}
            </h1>
            <p className="story-voice mt-5 text-[clamp(1.7rem,2.6vw,2.3rem)] leading-tight" data-reveal>
              {toy.tagline}
            </p>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft" data-reveal>
              {toy.storyLine}
            </p>
            <div className="mt-9" data-reveal>
              <PriceAndAdd toy={toy} />
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-x-6 gap-y-4 border-t border-ink/12 pt-6 text-sm" data-reveal>
              <div>
                <dt className="eyebrow text-ink-soft">Ages</dt>
                <dd className="mt-1 font-display font-bold">{toy.ageLabel}</dd>
              </div>
              <div>
                <dt className="eyebrow text-ink-soft">Made of</dt>
                <dd className="mt-1 font-display font-bold">{toy.material}</dd>
              </div>
              <div>
                <dt className="eyebrow text-ink-soft">In the box</dt>
                <dd className="mt-1 font-display font-bold">{toy.piecesLabel}</dd>
              </div>
            </dl>
          </div>
          <ToyHeroStage toy={toy} />
        </div>
      </section>

      {/* --------------------------------------------------------- the character */}
      <section className="relative px-5 pb-28 pt-28 sm:px-10 sm:pt-36" style={{ backgroundColor: toy.tintHex }}>
        <div className="edge edge-top edge-wave" style={{ ["--edge" as string]: toy.tintHex }} />
        <div className="mx-auto grid max-w-[1500px] gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
          <div>
            <p className="eyebrow text-ink/65" data-reveal>
              The character · {c.role}
            </p>
            <h2 className="display-xxl mt-3" data-reveal="chars">
              {c.name}
            </h2>
            <div
              className="mt-8 w-fit max-w-full rounded-[2rem] rounded-bl-md bg-bone px-7 py-5 font-display text-[clamp(1.3rem,2.2vw,1.9rem)] font-bold leading-snug shadow-paper"
              data-reveal
            >
              “{c.catchphrase}”
            </div>
          </div>
          <div className="space-y-8">
            <p className="text-[1.15rem] leading-relaxed text-ink/85" data-reveal>
              {c.intro}
            </p>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-5" data-reveal>
              {c.traits.map((t) => (
                <div key={t.label}>
                  <dt className="text-xs font-bold uppercase tracking-wider text-ink/65">{t.label}</dt>
                  <dd className="mt-2 flex gap-1.5" aria-label={`${t.value} out of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className="h-3 flex-1 rounded-full"
                        style={{ backgroundColor: n <= t.value ? toy.accentHex : "rgba(27,39,66,0.14)" }}
                      />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="grid gap-4 border-t border-ink/15 pt-6 sm:grid-cols-2" data-reveal>
              <p>
                <span className="eyebrow block text-ink/65">Loves</span>
                <span className="mt-1 block">{c.likes}</span>
              </p>
              <p>
                <span className="eyebrow block text-ink/65">Nemesis</span>
                <span className="mt-1 block">{c.nemesis}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- look closer */}
      <section className="bg-bone px-5 py-28 sm:px-10 sm:py-36">
        <div className="mx-auto grid max-w-[1500px] items-center gap-14 lg:grid-cols-[1fr_1fr] lg:gap-24">
          <div>
            <p className="eyebrow text-ink-soft" data-reveal>
              Look closer
            </p>
            <h2 className="display-lg mt-4 max-w-[14ch]" data-reveal="lines">
              Poke the numbers.
            </h2>
            <p className="mt-6 max-w-md text-ink-soft" data-reveal>
              Each note describes something you can see in this photograph: the colour of a band, the grain of an edge, a very small astronaut. Nothing here is a claim about testing or standards.
            </p>
          </div>
          <div data-reveal>
            <AnnotatedPhoto toy={toy} />
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- play ideas */}
      <section className="bg-paper px-5 py-28 sm:px-10 sm:py-36">
        <div className="mx-auto max-w-[1500px]">
          <p className="eyebrow text-ink-soft" data-reveal>
            How to play
          </p>
          <h2 className="display-xl mt-4" data-reveal="lines">
            Three first lines.
          </h2>
          <div className="mt-14 grid gap-6 md:grid-cols-3" data-reveal="stagger">
            {toy.playIdeas.map((idea, i) => (
              <div
                key={idea.title}
                className="rounded-[2.2rem] p-8 shadow-paper"
                style={{ backgroundColor: i === 1 ? toy.tintHex : "#fbf7ee" }}
              >
                <span
                  className="grid h-12 w-12 place-items-center rounded-full font-display text-lg font-extrabold text-bone"
                  style={{ backgroundColor: toy.accentHex }}
                >
                  {i + 1}
                </span>
                <h3 className="display-md mt-5">{idea.title}</h3>
                <p className="mt-3 leading-relaxed text-ink/80">{idea.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-16 flex flex-wrap items-center gap-x-10 gap-y-6 rounded-[2.2rem] bg-ink p-8 text-bone sm:p-12" data-reveal>
            <div className="flex-1">
              <p className="eyebrow text-mustard">Try this first</p>
              <p className="story-voice mt-3 text-[clamp(1.7rem,3vw,2.6rem)] leading-tight">{toy.playPrompt}</p>
            </div>
            <div className="hidden md:block">
              <HandNote arrow="down-left" className="text-mustard">
                then tell us how it went
              </HandNote>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- the details */}
      <section className="bg-bone px-5 py-24 sm:px-10">
        <div className="mx-auto grid max-w-[1500px] gap-14 lg:grid-cols-2 lg:gap-24">
          <div>
            <p className="eyebrow text-ink-soft" data-reveal>
              What it invites
            </p>
            <ul className="mt-5 flex flex-wrap gap-2" data-reveal>
              {toy.skills.map((s) => (
                <li key={s} className="rounded-full px-5 py-2.5 font-display text-lg font-bold" style={{ backgroundColor: toy.tintHex }}>
                  {s}
                </li>
              ))}
            </ul>
            <p className="mt-5 max-w-md text-sm text-ink-soft" data-reveal>
              Things this toy makes room for, not promises about what a child will learn.
            </p>
          </div>
          <div data-reveal>
            <p className="eyebrow text-ink-soft">The plain facts</p>
            <dl className="mt-5 divide-y divide-ink/10 border-y border-ink/10 text-[1.05rem]">
              {[
                ["Ages", toy.ageLabel],
                ["Made of", toy.material],
                ["In the box", toy.piecesLabel],
                [
                  "Certifications",
                  toy.verified.certifications.length
                    ? toy.verified.certifications.join(", ")
                    : "None listed yet. We only publish what we can document.",
                ],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 py-3.5">
                  <dt className="font-display font-bold">{k}</dt>
                  <dd className="text-ink/80">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- next / prev */}
      <section className="bg-paper px-5 py-24 sm:px-10">
        <div className="mx-auto grid max-w-[1500px] gap-6 md:grid-cols-2">
          {[
            { toy: prev, dir: "prev" as const },
            { toy: next, dir: "next" as const },
          ].map(({ toy: t, dir }) => (
            <TLink
              key={dir}
              href={`/toys/${t.slug}`}
              className="group relative flex items-center gap-6 overflow-hidden rounded-[2.4rem] p-6 transition-transform duration-500 ease-spring hover:-translate-y-1"
              style={{ backgroundColor: t.tintHex }}
            >
              <div className={`relative h-28 w-28 shrink-0 overflow-hidden ${SHAPE_CLASS[t.shape]} ${dir === "next" ? "order-2 ml-auto" : ""}`}>
                <Image src={t.image} alt="" fill sizes="112px" className="object-cover mix-blend-multiply" />
              </div>
              <div className={dir === "next" ? "text-right" : ""}>
                <p className="eyebrow inline-flex items-center gap-2 text-ink/65">
                  {dir === "prev" && <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />}
                  {dir === "prev" ? "Previous toy" : "Next toy"}
                  {dir === "next" && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
                </p>
                <p className="display-md mt-1">{t.character.name}</p>
                <p className="story-voice text-xl leading-tight text-ink/70">{t.tagline}</p>
              </div>
            </TLink>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------ more */}
      <section className="bg-bone px-5 pb-36 pt-24 sm:px-10">
        <div className="mx-auto max-w-[1500px]">
          <h2 className="display-lg" data-reveal="lines">
            Keep the box going.
          </h2>
          <div className="mt-14 grid items-start gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((t) => (
              <ToyCard key={t.id} toy={t} />
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
