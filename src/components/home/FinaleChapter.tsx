"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { toyById } from "@/data/toys";
import { SHAPE_CLASS } from "@/lib/shapes";
import { cn } from "@/lib/cn";
import { useChapterMarker } from "@/hooks/useChapterMarker";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { useBoxSummary, useToyBoxStore } from "@/store/useToyBoxStore";
import { useUIStore } from "@/store/useUIStore";
import { AddButton } from "@/components/cart/AddButton";
import { ChestIcon } from "@/components/cart/ChestIcon";
import { DraggableToy } from "@/components/cart/DraggableToy";
import { useDragActions, useDragState } from "@/components/cart/ToyBoxProvider";
import { Button } from "@/components/ui/Button";
import { HandNote } from "@/components/ui/HandNote";
import { SectionEdge } from "@/components/ui/SectionEdge";

const STARTERS = ["rainbow-stacker", "wooden-rocket", "coding-bot"] as const;
// The middle toy sits a little lower on wider screens, so the row feels played with, not lined up.
const OFFSETS = ["", "sm:mt-12", ""];

/** Final chapter — Your adventure starts here. A big toy box you can feed. */
export function FinaleChapter() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { registerDropZone } = useDragActions();
  const { overZone, dragging } = useDragState();
  const { count } = useBoxSummary();
  const setDrawerOpen = useToyBoxStore((s) => s.setDrawerOpen);
  const over = overZone === "finale";
  useChapterMarker(sectionRef, 7, 7, "Your adventure starts here");

  // While the big box is on screen it takes over from the dock at the bottom.
  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;
      ScrollTrigger.create({
        trigger: section,
        start: "top 45%",
        end: "bottom bottom",
        onToggle: (self) => useUIStore.getState().setDockHidden(self.isActive),
      });
      return () => useUIStore.getState().setDockHidden(false);
    },
    { scope: sectionRef }
  );

  useGSAP(
    () => {
      if (reduce) return;
      gsap.to("[data-float]", {
        y: (i: number) => (i % 2 ? -14 : 12),
        rotate: (i: number) => (i % 2 ? 4 : -4),
        duration: 2.6,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        stagger: { each: 0.4, from: "random" },
      });
    },
    { scope: sectionRef, dependencies: [reduce] }
  );

  return (
    <section
      ref={sectionRef}
      id="chapter-7"
      aria-label="Final chapter: Your adventure starts here"
      className="section-pt relative overflow-hidden bg-ink-deep pb-[var(--section-y-sm)] text-bone"
      style={{
        backgroundImage:
          "radial-gradient(circle at 15% 25%, rgba(251,247,238,0.5) 1px, transparent 1.6px), radial-gradient(circle at 80% 60%, rgba(251,247,238,0.35) 1px, transparent 1.6px), radial-gradient(circle at 45% 85%, rgba(251,247,238,0.3) 1px, transparent 1.6px)",
        backgroundSize: "120px 120px, 170px 170px, 210px 210px",
      }}
    >
      <SectionEdge color="var(--color-ink-deep)" />

      <div className="page-container relative flex flex-col items-center text-center">
        <p className="eyebrow mb-6 text-mustard" data-reveal>
          Final chapter
        </p>
        <h2 className="display-xl max-w-[12ch]" data-reveal="lines">
          Your adventure starts here.
        </h2>
        <p className="lead mt-8 max-w-lg text-sky" data-reveal>
          Drag a toy into the box. Then another. Then see what the floor has to say about it.
        </p>

        {/* the big toy box, with three toys to feed it */}
        <div className="relative mt-16 w-full max-w-3xl">
          <div className="flex items-start justify-center gap-3 sm:gap-10 lg:gap-16">
            {STARTERS.map((id, i) => {
              const toy = toyById(id);
              if (!toy) return null;
              return (
                <div key={id} data-float className={cn("relative z-10 w-[6.4rem] shrink-0 sm:w-[8.5rem] lg:w-[9.5rem]", OFFSETS[i])}>
                  <DraggableToy toy={toy} label="Drag me">
                    <div
                      className={cn("relative aspect-square w-full overflow-hidden border-[5px] border-bone shadow-lift", SHAPE_CLASS[toy.shape])}
                      style={{ backgroundColor: toy.tintHex }}
                    >
                      <Image
                        src={toy.image}
                        alt={`${toy.name}, photographed`}
                        fill
                        sizes="160px"
                        draggable={false}
                        className="pointer-events-none object-cover mix-blend-multiply"
                      />
                    </div>
                  </DraggableToy>
                  <div className="mt-3 flex items-center justify-center gap-2">
                    <span className="font-display text-sm font-bold">{toy.character.name}</span>
                    <AddButton toy={toy} tone="light" className="h-8 w-8 [&_svg]:h-4 [&_svg]:w-4" />
                  </div>
                </div>
              );
            })}
          </div>

          <div
            ref={(el) => {
              registerDropZone("finale", el);
              return () => registerDropZone("finale", null);
            }}
            className="relative mx-auto mt-12 flex w-[min(26rem,86%)] flex-col items-center"
          >
            <div
              aria-hidden="true"
              className={cn(
                "absolute -inset-10 rounded-full transition-all duration-700 ease-out-expo",
                over ? "scale-110 bg-mustard/35" : dragging ? "scale-100 bg-mustard/20" : "scale-90 bg-mustard/10"
              )}
              style={{ filter: "blur(28px)" }}
            />
            <div
              className={cn(
                "relative rounded-[3rem] p-6 transition-all duration-500 ease-spring",
                dragging && "outline-4 outline-offset-4 outline-dashed outline-mustard/80",
                over && "scale-105"
              )}
            >
              <ChestIcon open={over || !!dragging} className="h-[15rem] w-[17rem] sm:h-[17rem] sm:w-[19rem]" />
            </div>
            <p className="mt-3 font-display text-lg font-extrabold" aria-live="polite">
              {over ? "Let go!" : dragging ? "Right in here" : count > 0 ? `${count} ${count === 1 ? "toy" : "toys"} packed` : "The Toy Box"}
            </p>
          </div>

          <div className="absolute bottom-[16%] left-0 hidden lg:block">
            <HandNote arrow="down-right" className="text-mustard" arrowClassName="ml-6">
              this way, into the box
            </HandNote>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-center gap-4" data-reveal>
          <Button variant="mustard" size="lg" onClick={() => setDrawerOpen(true)} data-cursor="Open">
            {count > 0 ? `Open my Toy Box (${count})` : "Open my Toy Box"}
          </Button>
          <Button href="/toys" variant="ghost-light" size="lg">
            Explore every toy
          </Button>
        </div>
      </div>
    </section>
  );
}
