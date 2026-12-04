"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/cn";
import { toyById } from "@/data/toys";
import { useChapterMarker } from "@/hooks/useChapterMarker";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { CircuitSwitch } from "@/components/experiences/CircuitSwitch";
import { CodeBot } from "@/components/experiences/CodeBot";
import { Countdown } from "@/components/experiences/Countdown";
import { Xylophone } from "@/components/experiences/Xylophone";
import { TLink } from "@/components/shell/Transition";
import { Button } from "@/components/ui/Button";
import { HandNote } from "@/components/ui/HandNote";
import { SectionEdge } from "@/components/ui/SectionEdge";

const STATIONS = [
  { id: "xylophone", toyId: "rainbow-stacker", title: "Play Bow's rainbow", tip: "Tap the arches, or drag a finger across them.", Body: Xylophone },
  { id: "launch", toyId: "wooden-rocket", title: "Count Nova down", tip: "Five, four, three… You know how this goes.", Body: Countdown },
  { id: "circuit", toyId: "circuit-lab", title: "Close Volt's loop", tip: "Break the circle anywhere and everything stops.", Body: CircuitSwitch },
  { id: "code", toyId: "coding-bot", title: "Teach Rollo", tip: "Rollo does exactly what you tell it. Exactly.", Body: CodeBot },
] as const;

/** Chapter 05 — Play beyond imagination. Vertical scroll becomes a sideways journey. */
export function PlayStationsChapter({ eyebrow = "Chapter 05 · Play beyond imagination", label = "Chapter 5: Play beyond imagination" }: { eyebrow?: string; label?: string } = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [distance, setDistance] = useState(0);
  const reduce = useReducedMotion();
  useChapterMarker(sectionRef, 5, 7, "Play beyond imagination");

  // Section height = how far the track has to travel, so the scroll feels 1:1.
  useEffect(() => {
    const track = trackRef.current;
    const view = viewRef.current;
    if (!track || !view) return;
    const measure = () => setDistance(Math.max(0, track.scrollWidth - view.clientWidth));
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    ro.observe(view);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 60);
    return () => window.clearTimeout(t);
  }, [distance, reduce]);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const track = trackRef.current;
      const view = viewRef.current;
      if (!section || !track || !view || reduce) return;
      gsap.to(track, {
        x: () => -Math.max(0, track.scrollWidth - view.clientWidth),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.5,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (barRef.current) barRef.current.style.transform = `scaleX(${self.progress})`;
          },
        },
      });
    },
    { scope: sectionRef, dependencies: [reduce] }
  );

  return (
    <section
      ref={sectionRef}
      id="chapter-5"
      aria-label={label}
      className="relative bg-ink text-bone"
      style={{ height: reduce ? "auto" : distance ? `calc(${distance}px + 100svh)` : "420svh" }}
    >
      <SectionEdge color="var(--color-ink)" />
      <div
        ref={viewRef}
        className={cn(
          "overflow-hidden",
          reduce ? "relative overflow-x-auto py-[var(--section-y-sm)]" : "sticky top-0 flex h-[100svh] items-center"
        )}
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 30%, rgba(251,247,238,0.18) 1px, transparent 1.5px), radial-gradient(circle at 70% 70%, rgba(251,247,238,0.12) 1px, transparent 1.5px)",
          backgroundSize: "90px 90px, 140px 140px",
        }}
      >
        <div
          ref={trackRef}
          className="flex w-max items-stretch gap-6 pl-[max(var(--gutter),calc((100vw-var(--content-max))/2))] pr-[18vw] pt-10 sm:gap-10 sm:pt-12"
        >
          {/* intro */}
          <div className="flex w-[min(86vw,40rem)] shrink-0 flex-col justify-center">
            <p className="eyebrow mb-6 text-mustard">{eyebrow}</p>
            <h2 className="display-xl">Four little experiments.</h2>
            <p className="lead mt-8 max-w-md text-sky">
              Every toy has a trick. Here are four of them, small enough to try without leaving your chair.
            </p>
            <div className="mt-8">
              <HandNote arrow="down-right" className="text-mustard" arrowClassName="ml-2">
                keep scrolling sideways
              </HandNote>
            </div>
          </div>

          {STATIONS.map((s, i) => {
            const toy = toyById(s.toyId);
            if (!toy) return null;
            const Body = s.Body;
            return (
              <article
                key={s.id}
                aria-label={s.title}
                className="flex h-[min(70svh,44rem)] w-[min(88vw,36rem)] shrink-0 flex-col sm:h-[min(76svh,44rem)] rounded-[2.6rem] p-6 text-ink shadow-lift sm:p-8"
                style={{ backgroundColor: toy.tintHex }}
              >
                <header className="flex items-start justify-between gap-4">
                  <div>
                    <p className="eyebrow text-ink/85">
                      Station {i + 1} · Ages {toy.ageLabel}
                    </p>
                    <h3 className="display-md mt-1.5">{s.title}</h3>
                  </div>
                  <span
                    className="grid h-12 w-12 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold text-bone"
                    style={{ backgroundColor: `color-mix(in srgb, ${toy.accentHex} 84%, #1b2742)` }}
                  >
                    {i + 1}
                  </span>
                </header>
                <p className="story-voice mt-1 text-[1.25rem] leading-snug text-ink/85">{s.tip}</p>
                <div className="mt-3 min-h-0 flex-1">
                  <Body />
                </div>
                <footer className="mt-3 flex items-center justify-between gap-3 border-t border-ink/10 pt-3 text-sm">
                  <span className="text-ink/85">The real toy: {toy.name}</span>
                  <TLink
                    href={`/product/${toy.slug}`}
                    className="group inline-flex items-center gap-1.5 font-display font-bold underline-offset-4 hover:underline"
                  >
                    Meet {toy.character.name}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </TLink>
                </footer>
              </article>
            );
          })}

          {/* outro */}
          <div className="flex w-[min(80vw,30rem)] shrink-0 flex-col justify-center">
            <h3 className="display-lg">There&rsquo;s a whole room of these.</h3>
            <p className="lead mt-6 text-sky">
              Story dice, a 3D playroom you can spin, and more places to poke.
            </p>
            <div className="mt-8">
              <Button href="/world" variant="mustard" size="lg" data-cursor="Enter">
                Enter the Play Room
              </Button>
            </div>
          </div>
        </div>

        {!reduce && (
          <div className="absolute inset-x-0 top-[5.1rem] mx-auto flex w-[min(24rem,70vw)] items-center gap-3" aria-hidden="true">
            <span className="eyebrow text-bone/60">Scroll</span>
            <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-bone/20">
              <span ref={barRef} className="absolute inset-0 origin-left scale-x-0 rounded-full bg-mustard" />
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
