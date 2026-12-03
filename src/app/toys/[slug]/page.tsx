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
import { wash } from "@/lib/color";
import { SHAPE_RADIUS } from "@/lib/shapes";
import { PriceAndAdd } from "@/components/product/PriceAndAdd";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGallery } from "@/components/product/ProductGallery";
import { Accordion } from "@/components/ui/Accordion";
import { AnnotatedPhoto } from "@/components/ui/AnnotatedPhoto";
import { HandNote } from "@/components/ui/HandNote";
import { SectionEdge } from "@/components/ui/SectionEdge";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TLink } from "@/components/shell/Transition";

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
  const moreIds = more.map((t) => t.id);
  const c = toy.character;
  const certs = toy.verified.certifications;

  return (
    <article>
      {/* ------------------------------------------------------------------ the toy */}
      <section className="bg-paper pb-[var(--section-y-sm)] pt-[calc(var(--safe-top)+1.5rem)] sm:pt-[calc(var(--safe-top)+2.5rem)]">
        <div className="page-container">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-soft" data-reveal>
            <ol className="flex flex-wrap items-center gap-x-3 gap-y-1">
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

          <div className="mt-10 grid items-start gap-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-20 xl:gap-28">
            <div className="pdp-gallery min-w-0">
              <ProductGallery toy={toy} variant="page" />
            </div>

            <div className="min-w-0 lg:pt-2">
              <p className="eyebrow flex items-center gap-2.5 text-ink-soft" data-reveal>
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: toy.accentHex }}
                />
                No. {toy.no} · {chapter.kicker}
              </p>
              <h1 className="display-lg mt-6" data-reveal="lines">
                {toy.name}
              </h1>
              <p className="lead mt-6 text-ink-soft" data-reveal data-reveal-delay="0.1">
                {c.name}, {c.role.toLowerCase()}. {toy.tagline}
              </p>
              <p className="body-lg mt-7 max-w-[46ch] text-ink/80" data-reveal data-reveal-delay="0.15">
                {toy.storyLine}
              </p>

              <dl
                className="mt-10 grid grid-cols-3 gap-x-6 border-y border-ink/12 py-7"
                data-reveal
              >
                <div>
                  <dt className="eyebrow text-ink-soft">Ages</dt>
                  <dd className="mt-2.5 font-display font-bold leading-snug">{toy.ageLabel}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-ink-soft">Made of</dt>
                  <dd className="mt-2.5 font-display font-bold leading-snug">{toy.material}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-ink-soft">In the box</dt>
                  <dd className="mt-2.5 font-display font-bold leading-snug">{toy.piecesLabel}</dd>
                </div>
              </dl>

              <div
                className="mt-10 rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8"
                data-reveal
              >
                <PriceAndAdd toy={toy} />
                <p className="mt-6 border-t border-ink/10 pt-5 text-sm leading-relaxed text-ink-soft">
                  Your Toy Box is saved on this device. Checkout is a demo for now: nothing is charged or sent.
                </p>
              </div>

              <div className="mt-12" data-reveal>
                <Accordion title="What it invites" defaultOpen>
                  <ul className="flex flex-wrap gap-2.5">
                    {toy.skills.map((s) => (
                      <li
                        key={s}
                        className="rounded-full px-4 py-2 font-display font-bold"
                        style={{ backgroundColor: toy.tintHex }}
                      >
                        {s}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5">
                    Things this toy makes room for, not promises about what a child will learn.
                  </p>
                </Accordion>
                <Accordion title="Certifications &amp; safety">
                  <p>
                    {certs.length
                      ? certs.join(", ")
                      : "None listed yet. We only publish a certification or test result when we hold the paperwork."}{" "}
                    Ages are guidance, and you know your child best. Stay close to the youngest players, whatever the toy.
                  </p>
                </Accordion>
                <Accordion title="Shipping &amp; returns">
                  <p>
                    We&rsquo;re still finalising delivery areas, times and the returns policy, so we&rsquo;d rather say nothing than guess.{" "}
                    <TLink href="/faq" className="font-bold underline underline-offset-4">
                      Read the questions
                    </TLink>{" "}
                    or{" "}
                    <TLink href="/contact" className="font-bold underline underline-offset-4">
                      say hello
                    </TLink>{" "}
                    and we&rsquo;ll tell you the moment it&rsquo;s live.
                  </p>
                </Accordion>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ the character */}
      <section className="relative section-y" style={{ backgroundColor: toy.tintHex }}>
        <SectionEdge color={toy.tintHex} />
        <div className="page-container grid gap-16 lg:grid-cols-2 lg:gap-24">
          <div>
            <p className="eyebrow text-ink/70" data-reveal>
              The character · {c.role}
            </p>
            <h2 className="display-xxl mt-6" data-reveal="chars">
              {c.name}
            </h2>
            <div
              className="mt-10 w-fit max-w-full rounded-[2rem] rounded-bl-md bg-bone px-8 py-6 font-display text-[clamp(1.3rem,2.2vw,1.8rem)] font-bold leading-snug shadow-paper"
              data-reveal
            >
              “{c.catchphrase}”
            </div>
          </div>
          <div className="space-y-12">
            <p className="lead" data-reveal>
              {c.intro}
            </p>
            <dl className="grid grid-cols-2 gap-x-10 gap-y-8" data-reveal>
              {c.traits.map((t) => (
                <div key={t.label}>
                  <dt className="eyebrow text-ink/70">{t.label}</dt>
                  <dd className="mt-3 flex gap-1.5" aria-label={`${t.value} out of 5`}>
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
            <div className="grid gap-8 border-t border-ink/15 pt-8 sm:grid-cols-2" data-reveal>
              <p>
                <span className="eyebrow block text-ink/70">Loves</span>
                <span className="mt-2.5 block leading-relaxed">{c.likes}</span>
              </p>
              <p>
                <span className="eyebrow block text-ink/70">Nemesis</span>
                <span className="mt-2.5 block leading-relaxed">{c.nemesis}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- look closer */}
      <section className="relative section-y bg-bone">
        <SectionEdge color="var(--color-bone)" />
        <div className="page-container grid items-center gap-16 lg:grid-cols-2 lg:gap-24">
          <SectionHeader
            eyebrow="Look closer"
            title="Poke the numbers."
            size="lg"
            intro="Each note describes something you can see in this photograph: the colour of a band, the grain of an edge, a very small astronaut. Nothing here is a claim about testing or standards."
            introClassName="lead-sm max-w-[40ch]"
          />
          <div data-reveal className="mx-auto w-full max-w-[36rem]">
            <AnnotatedPhoto toy={toy} />
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- play ideas */}
      <section className="relative section-y bg-paper">
        <SectionEdge color="var(--color-paper)" />
        <div className="page-container">
          <SectionHeader eyebrow="How to play" title="Three first lines." />
          <div className="mt-16 grid gap-6 md:grid-cols-3 lg:gap-8" data-reveal="stagger">
            {toy.playIdeas.map((idea, i) => (
              <div
                key={idea.title}
                className="rounded-[2.2rem] p-8 shadow-paper sm:p-10"
                style={{ backgroundColor: i === 1 ? toy.tintHex : "#fbf7ee" }}
              >
                <span
                  className="grid h-12 w-12 place-items-center rounded-full font-display text-lg font-extrabold text-bone"
                  style={{ backgroundColor: toy.accentHex }}
                >
                  {i + 1}
                </span>
                <h3 className="display-md mt-7">{idea.title}</h3>
                <p className="body mt-4 text-ink/80">{idea.text}</p>
              </div>
            ))}
          </div>
          <div
            className="mt-14 flex flex-wrap items-center gap-x-12 gap-y-8 rounded-[2.4rem] bg-ink p-9 text-bone sm:p-14"
            data-reveal
          >
            <div className="min-w-0 flex-1">
              <p className="eyebrow text-mustard">Try this first</p>
              <p className="story-voice mt-5 text-[clamp(1.7rem,3vw,2.5rem)] leading-tight">
                {toy.playPrompt}
              </p>
            </div>
            <div className="hidden md:block">
              <HandNote arrow="down-left" className="text-mustard">
                then tell us how it went
              </HandNote>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- next, previous, more */}
      <section className="relative section-y bg-bone">
        <SectionEdge color="var(--color-bone)" />
        <div className="page-container">
          <div className="grid gap-6 md:grid-cols-2 lg:gap-8">
            {[
              { toy: prev, dir: "prev" as const },
              { toy: next, dir: "next" as const },
            ].map(({ toy: t, dir }) => (
              <TLink
                key={dir}
                href={`/toys/${t.slug}`}
                className="group relative flex items-center gap-7 overflow-hidden rounded-[2.2rem] p-6 transition-transform duration-500 ease-spring hover:-translate-y-1 sm:p-8"
                style={{ backgroundColor: wash(t.tintHex, 62) }}
              >
                <span
                  className={`relative block h-24 w-24 shrink-0 overflow-hidden rounded-[1.6rem] sm:h-28 sm:w-28 ${dir === "next" ? "order-2 ml-auto" : ""}`}
                  style={{ backgroundColor: t.tintHex }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-1/2 h-[72%] w-[72%] -translate-x-1/2 -translate-y-1/2"
                    style={{ background: wash(t.tintHex, 38), borderRadius: SHAPE_RADIUS[t.shape] }}
                  />
                  <Image src={t.image} alt="" fill sizes="112px" className="object-cover mix-blend-multiply" />
                </span>
                <span className={`block min-w-0 flex-1 ${dir === "next" ? "text-right" : ""}`}>
                  <span className="eyebrow inline-flex items-center gap-2 text-ink/70">
                    {dir === "prev" && <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />}
                    {dir === "prev" ? "Previous toy" : "Next toy"}
                    {dir === "next" && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
                  </span>
                  <span className="display-md mt-2 block">{t.character.name}</span>
                  <span className="story-voice mt-1 block text-[1.1rem] leading-snug text-ink/70">{t.tagline}</span>
                </span>
              </TLink>
            ))}
          </div>

          <div className="mt-[var(--section-y-sm)]">
            <SectionHeader eyebrow="More from the shelf" title="Keep the box going." size="lg" titleClassName="max-w-[20ch]" />
            <div className="mt-16 grid gap-x-8 gap-y-20 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
              {more.map((t) => (
                <ProductCard key={t.id} toy={t} list={moreIds} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </article>
  );
}
