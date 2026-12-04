import { BookOpen, Users } from "lucide-react";
import { chapterById, type ToyProduct } from "@/data/toys";
import { AnnotatedPhoto } from "@/components/ui/AnnotatedPhoto";
import { HandNote } from "@/components/ui/HandNote";
import { SectionEdge } from "@/components/ui/SectionEdge";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TLink } from "@/components/shell/Transition";

/**
 * Only for the ToyTale story toys: the character who lives in the toy, a close look at the photograph
 * and three ways to start playing. It sits below the shopping content so it never gets in the way of buying.
 */
export function StorySections({ toy }: { toy: ToyProduct }) {
  const c = toy.character;
  const chapter = chapterById(toy.ageGroup);
  return (
    <div aria-label={`The story behind ${toy.name}`}>
      {/* ------------------------------------------------------------ the character */}
      <section className="relative section-y" style={{ backgroundColor: toy.tintHex }}>
        <SectionEdge color={toy.tintHex} />
        <div className="page-container grid gap-16 lg:grid-cols-2 lg:gap-24">
          <div>
            <p className="eyebrow text-ink/70" data-reveal>
              Part of the ToyTale story · {chapter.collection}
            </p>
            <h2 className="display-xxl mt-6" data-reveal="chars">
              {c.name}
            </h2>
            <p className="eyebrow mt-4 text-ink/70">{c.role}</p>
            <div
              className="mt-10 w-fit max-w-full rounded-[2rem] rounded-bl-md bg-bone px-8 py-6 font-display text-[clamp(1.3rem,2.2vw,1.8rem)] font-bold leading-snug shadow-paper"
              data-reveal
            >
              “{c.catchphrase}”
            </div>
            <div className="mt-10 flex flex-wrap gap-3">
              <TLink href="/characters" className="inline-flex h-12 items-center gap-2.5 rounded-full bg-ink px-6 font-display font-bold text-bone transition-transform hover:scale-105">
                <Users className="h-5 w-5" /> Meet the whole cast
              </TLink>
              <TLink href="/story" className="inline-flex h-12 items-center gap-2.5 rounded-full bg-bone px-6 font-display font-bold ring-2 ring-ink/15 transition-colors hover:ring-ink">
                <BookOpen className="h-5 w-5" /> Read our story
              </TLink>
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
                      <span key={n} className="h-3 flex-1 rounded-full" style={{ backgroundColor: n <= t.value ? toy.accentHex : "rgba(27,39,66,0.14)" }} />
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
              <div key={idea.title} className="rounded-[2.2rem] p-8 shadow-paper sm:p-10" style={{ backgroundColor: i === 1 ? toy.tintHex : "#fbf7ee" }}>
                <span className="grid h-12 w-12 place-items-center rounded-full font-display text-lg font-extrabold text-bone" style={{ backgroundColor: toy.accentHex }}>
                  {i + 1}
                </span>
                <h3 className="display-md mt-7">{idea.title}</h3>
                <p className="body mt-4 text-ink/80">{idea.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-14 flex flex-wrap items-center gap-x-12 gap-y-8 rounded-[2.4rem] bg-ink p-9 text-bone sm:p-14" data-reveal>
            <div className="min-w-0 flex-1">
              <p className="eyebrow text-mustard">Try this first</p>
              <p className="story-voice mt-5 text-[clamp(1.7rem,3vw,2.5rem)] leading-tight">{toy.playPrompt}</p>
            </div>
            <div className="hidden md:block">
              <HandNote arrow="down-left" className="text-mustard">
                then tell us how it went
              </HandNote>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
