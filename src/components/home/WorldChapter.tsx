"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { HONESTY_NOTE, PRINCIPLES } from "@/data/brand";
import { TOY_CATALOG } from "@/data/toys";
import { cn } from "@/lib/cn";
import { useChapterMarker } from "@/hooks/useChapterMarker";
import { AnnotatedPhoto } from "@/components/ui/AnnotatedPhoto";
import { Button } from "@/components/ui/Button";
import { Marquee } from "@/components/ui/Marquee";
import { SectionEdge } from "@/components/ui/SectionEdge";

const CARD_COLORS = ["#f1c1b0", "#f5dc9a", "#bcd3c2", "#a9cade"];

/** Chapter 06 — The world behind the toys. Editorial, with nothing we can't back up. */
export function WorldChapter() {
  const sectionRef = useRef<HTMLElement>(null);
  const [picked, setPicked] = useState("wooden-rocket");
  const toy = TOY_CATALOG.find((t) => t.id === picked) ?? TOY_CATALOG[2];
  useChapterMarker(sectionRef, 6, 7, "The world behind the toys");

  return (
    <section
      ref={sectionRef}
      id="chapter-6"
      aria-label="Chapter 6: The world behind the toys"
      className="section-pt relative bg-paper pb-[var(--section-y-sm)]"
    >
      <SectionEdge color="var(--color-paper)" />

      <div className="page-container">
        <p className="eyebrow mb-6 text-ink-soft" data-reveal>
          Chapter 06 · The world behind the toys
        </p>
        <h2 className="display-xl max-w-[16ch]" data-reveal="lines">
          We don&rsquo;t make noise. <span className="story-voice font-normal text-clay">We make room.</span>
        </h2>

        {/* principles: four plain asks, laid out side by side */}
        <div className="mt-16 grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div className="lg:self-start">
            <p className="lead" data-reveal>
              Choosing a toy is choosing an opening line. These are the four things we ask of every one before it earns a place on the shelf.
            </p>
            <p className="body mt-6 max-w-md text-ink-soft" data-reveal data-reveal-delay="0.1">
              They&rsquo;re principles, not promises about any one product. Product pages stay specific and plain.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2" data-reveal="stagger">
            {PRINCIPLES.map((p, i) => (
              <div
                key={p.n}
                className="flex flex-col rounded-[2rem] p-7 shadow-lift sm:p-8"
                style={{ backgroundColor: CARD_COLORS[i] }}
              >
                <span
                  className="font-display text-[3.5rem] font-extrabold leading-none text-ink/80"
                  style={{ fontStretch: "80%" }}
                >
                  {p.n}
                </span>
                <h3 className="display-md mt-5">{p.title}</h3>
                <p className="body mt-3 text-ink/80">{p.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* look closer */}
        <div className="mt-[var(--section-y-sm)] grid items-start gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
          <div>
            <p className="eyebrow text-ink-soft" data-reveal>
              Look closer
            </p>
            <h3 className="display-lg mt-4" data-reveal="lines">
              The craft you can actually see.
            </h3>
            <p className="mt-5 max-w-md text-ink-soft" data-reveal>
              Pick a toy, then poke the numbers on its photograph. Every note describes something you can see in the picture, and nothing more.
            </p>
            <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Choose a toy to look at">
              {TOY_CATALOG.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPicked(t.id)}
                  aria-pressed={picked === t.id}
                  aria-label={`Look closer at ${t.character.name}`}
                  className={cn(
                    "relative h-16 w-16 overflow-hidden rounded-full ring-2 transition-all duration-300 ease-spring",
                    picked === t.id ? "scale-110 ring-ink" : "opacity-70 ring-transparent hover:opacity-100"
                  )}
                  style={{ backgroundColor: t.tintHex }}
                >
                  <Image src={t.image} alt="" fill sizes="64px" className="object-cover mix-blend-multiply" />
                </button>
              ))}
            </div>
            <p className="story-voice mt-6 text-[1.6rem]">
              {toy.name} · <span className="text-ink-soft">{toy.material}</span>
            </p>
          </div>
          <div data-reveal>
            <AnnotatedPhoto key={toy.id} toy={toy} />
          </div>
        </div>

        {/* honesty */}
        <div className="mt-[var(--section-y-sm)] overflow-hidden rounded-[2.8rem] bg-ink p-8 text-bone sm:p-12" data-reveal>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
            <div>
              <p className="eyebrow text-mustard">A note on safety &amp; quality</p>
              <h3 className="display-lg mt-4">No badge we can&rsquo;t back up.</h3>
              <p className="story-voice mt-5 text-[1.6rem] leading-snug text-sky">{HONESTY_NOTE}</p>
              <div className="mt-8">
                <Button href="/faq" variant="mustard">
                  Read the questions
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[26rem] text-left text-sm">
                <caption className="eyebrow pb-3 text-left text-bone/60">What we list for each toy, plainly</caption>
                <thead>
                  <tr className="border-b border-bone/20 text-bone/60">
                    <th className="pb-2 font-semibold">Toy</th>
                    <th className="pb-2 font-semibold">Material</th>
                    <th className="pb-2 font-semibold">Ages</th>
                  </tr>
                </thead>
                <tbody>
                  {TOY_CATALOG.map((t) => (
                    <tr key={t.id} className="border-b border-bone/10">
                      <td className="py-2.5 pr-4 font-display font-bold">{t.character.name}</td>
                      <td className="py-2.5 pr-4 text-bone/80">{t.material}</td>
                      <td className="py-2.5 text-bone/80">{t.ageLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-[var(--section-y-sm)] border-y border-ink/10 py-6">
        <Marquee
          items={["Open-ended", "Hands-on", "Screen-free", "A first line", "Blank pages", "Floor-sized"]}
          duration={46}
          className="font-display text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold"
        />
      </div>
    </section>
  );
}
