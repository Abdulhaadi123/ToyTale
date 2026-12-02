"use client";

import { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/cn";
import { AGE_CHAPTERS, TOY_CATALOG, type AgeGroupId } from "@/data/toys";
import { useChapterMarker } from "@/hooks/useChapterMarker";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { Button } from "@/components/ui/Button";
import { HandNote } from "@/components/ui/HandNote";
import { ToyCard } from "@/components/ui/ToyCard";

const OFFSETS = ["", "lg:mt-24", "lg:mt-10", "", "lg:mt-16", "lg:mt-4"];
const SPEEDS = [0, 0.55, 0.25, 0.3, 0, 0.5];

/** Chapter 04 — Explore the collection. */
export function CollectionChapter() {
  const sectionRef = useRef<HTMLElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<"all" | AgeGroupId>("all");
  const reduce = useReducedMotion();
  useChapterMarker(sectionRef, 4, 7, "Explore the collection");

  useGSAP(
    () => {
      if (reduce || !wallRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        gsap.utils.toArray<HTMLElement>("[data-speed]", wallRef.current).forEach((el) => {
          const speed = parseFloat(el.dataset.speed || "0");
          if (!speed) return;
          gsap.to(el, {
            y: -90 * speed,
            ease: "none",
            scrollTrigger: { trigger: wallRef.current, start: "top bottom", end: "bottom top", scrub: true },
          });
        });
      });
      ScrollTrigger.refresh();
      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [reduce] }
  );

  const tabs: { id: "all" | AgeGroupId; label: string; sub: string; n: number }[] = [
    { id: "all", label: "All six", sub: "Ages 0–14", n: TOY_CATALOG.length },
    ...AGE_CHAPTERS.map((c) => ({
      id: c.id,
      label: c.collection,
      sub: `Ages ${c.id}`,
      n: TOY_CATALOG.filter((t) => t.ageGroup === c.id).length,
    })),
  ];

  return (
    <section
      ref={sectionRef}
      id="chapter-4"
      aria-label="Chapter 4: Explore the collection"
      className="relative bg-bone pb-28 pt-28 sm:pb-40 sm:pt-40"
    >
      <div className="edge edge-top edge-wave" style={{ ["--edge" as string]: "var(--color-bone)" }} />
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <header className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow text-ink-soft" data-reveal>
              Chapter 04 · Explore the collection
            </p>
            <h2 className="display-xl mt-5" data-reveal="lines">
              Six toys. Pick one up.
            </h2>
          </div>
          <div className="relative">
            <p className="story-voice text-[1.7rem] leading-snug text-ink-soft" data-reveal data-reveal-delay="0.15">
              Grab any toy by its photo and drop it into the Toy Box at the bottom of your screen. Or just tap the plus.
            </p>
            <div className="absolute -top-16 right-0 hidden lg:block" data-reveal data-reveal-delay="0.6">
              <HandNote arrow="down-left" arrowClassName="ml-4">
                yes, really, drag it
              </HandNote>
            </div>
          </div>
        </header>

        <div
          className="mt-12 flex flex-wrap gap-2.5"
          role="group"
          aria-label="Filter the shelf by age"
          data-reveal
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              aria-pressed={filter === t.id}
              className={cn(
                "group flex items-center gap-3 rounded-full py-2 pl-5 pr-3 font-display font-bold transition-all duration-300 ease-spring",
                filter === t.id
                  ? "bg-ink text-bone shadow-[0_5px_0_0_var(--color-ink-deep)]"
                  : "bg-paper text-ink ring-1 ring-ink/12 hover:-translate-y-0.5"
              )}
            >
              <span>
                {t.label} <span className="font-normal opacity-60">· {t.sub}</span>
              </span>
              <span
                className={cn(
                  "grid h-7 w-7 place-items-center rounded-full text-xs",
                  filter === t.id ? "bg-mustard text-ink" : "bg-ink/10"
                )}
              >
                {t.n}
              </span>
            </button>
          ))}
        </div>

        <div
          ref={wallRef}
          className="mt-14 grid grid-cols-1 gap-x-10 gap-y-20 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-24"
        >
          {TOY_CATALOG.map((toy, i) => (
            <div key={toy.id} data-speed={SPEEDS[i]} className={cn(OFFSETS[i])}>
              <div data-reveal data-reveal-delay={(i % 3) * 0.08}>
                <ToyCard toy={toy} dimmed={filter !== "all" && toy.ageGroup !== filter} priority={i < 2} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-24 flex flex-col items-center gap-5 text-center" data-reveal>
          <p className="story-voice text-[1.8rem]">That&rsquo;s the shelf. Every toy has its own page, character and play ideas.</p>
          <Button href="/toys" size="lg" data-cursor="Go">
            See the whole shelf
          </Button>
        </div>
      </div>
    </section>
  );
}
