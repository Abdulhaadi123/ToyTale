"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import { ArrowDown } from "lucide-react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/scroll";
import { useChapterMarker } from "@/hooks/useChapterMarker";
import { useInView } from "@/hooks/useInView";
import { useMediaQuery, useReducedMotion, useFinePointer } from "@/hooks/useMediaQuery";
import { useWebGLSupport } from "@/hooks/useWebGL";
import { useUIStore } from "@/store/useUIStore";
import { Boundary3D } from "@/components/three/Boundary3D";
import { Button } from "@/components/ui/Button";
import { HandNote } from "@/components/ui/HandNote";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

const TILE_COLORS = ["bg-clay text-bone", "bg-mustard text-ink", "bg-sage text-bone", "bg-sky-deep text-bone", "bg-blush text-ink", "bg-clay text-bone", "bg-mustard text-ink"];

/** The same word, as flat paper tiles — used when WebGL isn't available. */
function TileFallback() {
  return (
    <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <div className="flex flex-wrap items-center justify-center gap-2 px-6 sm:gap-3">
        {"ToyTale".split("").map((ch, i) => (
          <span
            key={i}
            className={`grid h-16 w-16 place-items-center rounded-2xl font-display text-4xl font-extrabold shadow-paper sm:h-24 sm:w-24 sm:text-6xl ${TILE_COLORS[i]} ${i === 3 ? "ml-4" : ""}`}
            style={{ transform: `rotate(${[-4, 3, -2, 4, -3, 2, -4][i]}deg)` }}
          >
            {ch}
          </span>
        ))}
      </div>
    </div>
  );
}

function Cloud({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 200 100" className={className} style={style} aria-hidden="true">
      <g fill="#fbf7ee">
        <rect x="6" y="46" width="188" height="44" rx="22" />
        <circle cx="62" cy="46" r="30" />
        <circle cx="112" cy="36" r="38" />
        <circle cx="158" cy="50" r="26" />
      </g>
    </svg>
  );
}

/** Chapter 01 — Enter the world of imagination. */
export function HeroChapter() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const duskRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);

  const webgl = useWebGLSupport();
  const inView = useInView(stickyRef, "0px");
  const introDone = useUIStore((s) => s.introDone);
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const compact = useMediaQuery("(max-aspect-ratio: 4/5)", false);
  useChapterMarker(sectionRef, 1, 7, "Enter the world of imagination");

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section || reduce) return;

      // scroll → 3D camera flight, copy fade, sky turning toward dusk
      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          progress.current = self.progress;
          if (duskRef.current) duskRef.current.style.opacity = String(self.progress * 0.5);
        },
      });
      gsap.to([copyRef.current, noteRef.current], {
        opacity: 0,
        y: -70,
        ease: "none",
        scrollTrigger: { trigger: section, start: "top top", end: "38% top", scrub: true },
      });
      gsap.to("[data-hill]", {
        yPercent: (i: number) => 12 + i * 10,
        ease: "none",
        scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: true },
      });

      // mouse parallax for sun, clouds and hills
      if (fine) {
        const layers = gsap.utils.toArray<HTMLElement>("[data-depth]", section);
        const movers = layers.map((el) => ({
          x: gsap.quickTo(el, "x", { duration: 0.9, ease: "power3" }),
          y: gsap.quickTo(el, "y", { duration: 0.9, ease: "power3" }),
          d: parseFloat(el.dataset.depth || "0"),
        }));
        const onMove = (e: PointerEvent) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          movers.forEach((m) => {
            m.x(nx * m.d);
            m.y(ny * m.d * 0.5);
          });
        };
        section.addEventListener("pointermove", onMove);
        return () => section.removeEventListener("pointermove", onMove);
      }
    },
    { scope: sectionRef, dependencies: [reduce, fine] }
  );

  return (
    <section
      ref={sectionRef}
      id="chapter-1"
      aria-label="Chapter 1: Enter the world of imagination"
      className="relative"
      style={{ height: reduce ? "100svh" : "235svh" }}
    >
      <div ref={stickyRef} className="sticky top-0 h-[100svh] overflow-hidden">
        {/* ---------- sky ---------- */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #a9cade 0%, #cfe0e1 38%, #f2e3c6 72%, #f6d9b4 100%)",
          }}
        />
        <div
          ref={duskRef}
          className="absolute inset-0 opacity-0"
          style={{
            background:
              "linear-gradient(180deg, #8d9fc4 0%, #d9a8a0 60%, #eeb98e 100%)",
          }}
        />

        <div data-depth="-26" className="absolute left-[8%] top-[16%] will-change-transform sm:left-[14%] sm:top-[20%]">
          <div className="relative h-[34vmin] w-[34vmin]">
            <span className="absolute inset-0 rounded-full bg-mustard/20" />
            <span className="absolute inset-[11%] rounded-full bg-mustard/35" />
            <span className="absolute inset-[24%] rounded-full bg-mustard" />
          </div>
        </div>

        <div data-depth="-40" className="absolute inset-x-0 top-[10%] will-change-transform">
          <Cloud className="absolute left-[56%] h-24 w-auto opacity-95 sm:h-32" style={{ animation: "bob 9s ease-in-out infinite" }} />
          <Cloud className="absolute left-[78%] top-14 h-16 w-auto opacity-80 sm:h-20" style={{ animation: "bob 11s ease-in-out infinite 1s" }} />
          <Cloud className="absolute left-[30%] top-24 h-14 w-auto opacity-70 sm:h-16" style={{ animation: "bob 13s ease-in-out infinite 2s" }} />
        </div>

        {/* ---------- paper hills ---------- */}
        <div className="absolute inset-x-0 bottom-0 h-[52%]">
          <svg
            data-hill
            data-depth="30"
            viewBox="0 0 1600 468"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full will-change-transform"
            aria-hidden="true"
          >
            <path d="M0 120C220 40 420 60 640 130S1000 190 1220 110 1480 50 1600 100V468H0Z" fill="#9dbfd6" />
          </svg>
          <svg
            data-hill
            data-depth="52"
            viewBox="0 0 1600 468"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full will-change-transform"
            style={{ filter: "drop-shadow(0 -8px 12px rgba(27,39,66,0.18))" }}
            aria-hidden="true"
          >
            <path d="M0 150C200 80 380 100 560 145S900 195 1100 135 1440 100 1600 140V468H0Z" fill="#8aab94" />
            <g fill="#3f6b57">
              <rect x="254" y="96" width="9" height="32" rx="3" />
              <circle cx="258" cy="84" r="26" />
              <rect x="1250" y="104" width="9" height="30" rx="3" />
              <circle cx="1254" cy="94" r="21" />
              <rect x="1334" y="112" width="8" height="26" rx="3" />
              <circle cx="1338" cy="104" r="17" />
            </g>
          </svg>
          <svg
            data-hill
            data-depth="80"
            viewBox="0 0 1600 468"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full will-change-transform"
            style={{ filter: "drop-shadow(0 -10px 14px rgba(17,26,48,0.3))" }}
            aria-hidden="true"
          >
            <path d="M0 190C220 140 440 150 660 184S1040 215 1280 160 1500 140 1600 158V468H0Z" fill="#3f6b57" />
            <path d="M0 330C260 296 520 322 800 350S1320 358 1600 328V468H0Z" fill="#2f5545" />
          </svg>
        </div>

        {/* ---------- 3D: the letter blocks ---------- */}
        <div className="absolute inset-0">
          {webgl ? (
            <Boundary3D fallback={<TileFallback />}>
              <HeroScene
                active={inView}
                play={introDone}
                progress={progress}
                eventSource={sectionRef}
                compact={compact}
                instant={reduce}
              />
            </Boundary3D>
          ) : (
            <TileFallback />
          )}
        </div>

        {/* ---------- copy ---------- */}
        <div
          ref={copyRef}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 mx-auto flex max-w-[1500px] flex-col gap-5 px-5 pb-28 sm:px-10 sm:pb-[max(2.6rem,6vh)] lg:flex-row lg:items-end lg:justify-between lg:gap-12"
        >
          <div className="lg:max-w-[52rem]">
            <p className="eyebrow mb-3 hidden text-bone/90 sm:block" data-reveal data-reveal-delay="0.1">
              Chapter 01 · Enter the world of imagination
            </p>
            <h1
              className="font-display font-extrabold leading-[0.9] tracking-tight text-bone drop-shadow-[0_3px_0_rgba(17,26,48,0.28)]"
              style={{ fontSize: "clamp(2.7rem, 7.4vw, 7.4rem)", fontStretch: "84%" }}
              data-reveal="lines"
              data-reveal-delay="0.15"
            >
              Toys that start the story.
            </h1>
          </div>

          <div className="pointer-events-auto flex flex-col gap-5 lg:max-w-sm lg:pb-3">
            <p className="story-voice text-[1.55rem] leading-snug text-bone sm:text-[1.8rem]" data-reveal data-reveal-delay="0.45">
              Wooden, tactile, screen-free playthings for ages 0 to 14. Every one is a first line. The child writes the rest.
            </p>
            <div className="flex flex-wrap items-center gap-3" data-reveal data-reveal-delay="0.6">
              <Button
                variant="mustard"
                size="lg"
                icon={<ArrowDown className="h-5 w-5" />}
                onClick={() => scrollToTarget("#chapter-2", { duration: 1.8 })}
                data-cursor="Begin"
              >
                Begin the story
              </Button>
              <Button href="/toys" variant="ghost-light" size="lg">
                Browse the toys
              </Button>
            </div>
          </div>
        </div>

        {/* handwritten nudge */}
        <div ref={noteRef} className="pointer-events-none absolute left-[46%] top-[27%] z-10 hidden md:block" data-reveal data-reveal-delay="1.2">
          <HandNote arrow="down-left" className="text-clay-deep" arrowClassName="ml-2">
            poke the blocks!
          </HandNote>
        </div>
      </div>
    </section>
  );
}
