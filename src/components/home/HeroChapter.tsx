"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import { ArrowDown } from "lucide-react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/scroll";
import { SPLIT_QUERY } from "@/lib/layout";
import { useChapterMarker } from "@/hooks/useChapterMarker";
import { useInView } from "@/hooks/useInView";
import { useMediaQuery, useReducedMotion, useFinePointer } from "@/hooks/useMediaQuery";
import { useWebGLSupport } from "@/hooks/useWebGL";
import { useUIStore } from "@/store/useUIStore";
import { Boundary3D } from "@/components/three/Boundary3D";
import { Button } from "@/components/ui/Button";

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
  const duskRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);

  const webgl = useWebGLSupport();
  const inView = useInView(stickyRef, "0px");
  const introDone = useUIStore((s) => s.introDone);
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  // wide and landscape screens: copy on the left, the toy blocks in their own column on the right
  const split = useMediaQuery(SPLIT_QUERY, false);
  const roomy = useMediaQuery("(min-width: 640px) and (min-height: 560px)", false);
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
      gsap.to(copyRef.current, {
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
      style={{ height: reduce ? "100svh" : "210svh" }}
    >
      <div ref={stickyRef} className="sticky top-0 flex h-[100svh] flex-col overflow-hidden split:block">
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

        <div data-depth="-26" className="absolute right-[4%] top-[12%] will-change-transform split:right-[9%] split:top-[17%]">
          <div className="relative h-[30vmin] w-[30vmin]">
            <span className="absolute inset-0 rounded-full bg-mustard/20" />
            <span className="absolute inset-[11%] rounded-full bg-mustard/35" />
            <span className="absolute inset-[24%] rounded-full bg-mustard" />
          </div>
        </div>

        <div data-depth="-40" className="absolute inset-x-0 top-[11%] will-change-transform">
          <Cloud className="absolute left-[3%] top-24 h-12 w-auto opacity-80 sm:h-14 split:left-[41%] split:top-6 split:h-16" style={{ animation: "bob 11s ease-in-out infinite 1s" }} />
          <Cloud className="absolute left-[66%] top-2 hidden h-16 w-auto opacity-90 sm:block sm:h-20 split:hidden" style={{ animation: "bob 9s ease-in-out infinite" }} />
        </div>

        {/* ---------- paper hills ---------- */}
        <div className="absolute inset-x-0 bottom-0 h-[clamp(8rem,22svh,15rem)]">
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
              <g className="hidden split:inline">
                <rect x="254" y="96" width="9" height="32" rx="3" />
                <circle cx="258" cy="84" r="26" />
              </g>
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
        <div className="relative min-h-0 flex-1 split:absolute split:inset-0">
          {webgl ? (
            <Boundary3D fallback={<TileFallback />}>
              <HeroScene
                active={inView}
                play={introDone}
                progress={progress}
                eventSource={sectionRef}
                host={stickyRef}
                layout={split ? "split" : "stack"}
                instant={reduce}
              />
            </Boundary3D>
          ) : (
            <TileFallback />
          )}
        </div>

        {/* ---------- copy ---------- */}
        <div ref={copyRef} className="relative z-10 shrink-0 split:pointer-events-none split:absolute split:inset-0">
          <div className="page-container flex flex-col justify-end pb-[calc(clamp(8rem,22svh,15rem)*0.3)] sm:pb-[calc(clamp(8rem,22svh,15rem)+1rem)] split:h-full split:justify-center split:pb-[calc(clamp(8rem,22svh,15rem)*0.4)] split:pt-[calc(var(--safe-top)+0.5rem)]">
            <div className="max-w-[34rem] text-ink split:max-w-[min(37rem,calc(46vw-var(--gutter)))]">
              <p className="eyebrow mb-5 hidden text-ink-soft sm:block [@media(max-height:500px)]:hidden" data-reveal data-reveal-start="top 100%" data-reveal-delay="0.1">
                Chapter 01 · Enter the world of imagination
              </p>
              <h1
                className="font-display font-extrabold leading-[0.95] tracking-tight"
                style={{ fontSize: "clamp(2.6rem, min(6.4vw, 11svh), 6.6rem)", fontStretch: "84%" }}
                data-reveal="lines"
                data-reveal-start="top 100%"
                data-reveal-delay="0.15"
              >
                Toys that start the story.
              </h1>
              <p
                className="story-voice mt-6 max-w-[32ch] text-[clamp(1.2rem,1.05rem+0.45vw,1.55rem)] leading-snug text-ink-soft [@media(max-height:500px)]:hidden"
                data-reveal
                data-reveal-start="top 100%"
                data-reveal-delay="0.45"
              >
                Wooden, tactile, screen-free playthings for ages 0 to 14. Every one is a first line. The child writes the rest.
              </p>
              <div className="pointer-events-auto mt-8 flex flex-wrap items-center gap-3 sm:gap-4 [@media(max-height:500px)]:mt-5" data-reveal data-reveal-start="top 100%" data-reveal-delay="0.6">
                <Button
                  variant="mustard"
                  size={roomy ? "lg" : "md"}
                  icon={roomy ? <ArrowDown className="h-5 w-5" /> : undefined}
                  onClick={() => scrollToTarget("#chapter-2", { duration: 1.8 })}
                  data-cursor="Begin"
                >
                  Begin the story
                </Button>
                {/* only on phones do the buttons sit on the dark hills and need the light outline */}
                <span className="hidden max-sm:inline-flex split:hidden">
                  <Button href="/shop" variant="ghost-light" size="md">
                    Browse the toys
                  </Button>
                </span>
                <span className="hidden sm:inline-flex max-sm:split:inline-flex [@media(max-height:500px)]:hidden">
                  <Button href="/shop" variant="ghost" size={roomy ? "lg" : "md"}>
                    Browse the toys
                  </Button>
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
