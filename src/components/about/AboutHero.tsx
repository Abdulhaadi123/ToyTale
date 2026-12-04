"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDown, Play } from "lucide-react";
import { SPLIT_QUERY } from "@/lib/layout";
import { scrollToTarget } from "@/lib/scroll";
import { useInView } from "@/hooks/useInView";
import { useFinePointer, useMediaQuery, useReducedMotion } from "@/hooks/useMediaQuery";
import { useWebGLSupport } from "@/hooks/useWebGL";
import { useUIStore } from "@/store/useUIStore";
import { Boundary3D } from "@/components/three/Boundary3D";
import { Cloud, PaperHills, TileFallback } from "@/components/home/HeroScenery";
import { TLink } from "@/components/shell/Transition";
import { PlayStoryButton } from "./StoryModeProvider";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

/** Layers drift a little with the pointer. Plain CSS variables and transitions: no animation library needed. */
const drift = (x: number, y = x * 0.5) => ({
  transform: `translate3d(calc(var(--px, 0) * ${x}px), calc(var(--py, 0) * ${y}px), 0)`,
  transition: "transform 900ms cubic-bezier(0.16, 1, 0.3, 1)",
});

/**
 * The About page's first screen: the storybook sky, hills and tumbling "ToyTale" blocks. The 3D waits until the
 * browser is idle, so the headline and buttons are on screen first.
 */
export function AboutHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const webgl = useWebGLSupport();
  const inView = useInView(sectionRef, "0px");
  const introDone = useUIStore((s) => s.introDone);
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const split = useMediaQuery(SPLIT_QUERY, false);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const id = w.requestIdleCallback ? w.requestIdleCallback(() => setArmed(true), { timeout: 1200 }) : window.setTimeout(() => setArmed(true), 500);
    return () => (w.cancelIdleCallback ? w.cancelIdleCallback(id) : window.clearTimeout(id));
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !fine || reduce) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--px", String(e.clientX / window.innerWidth - 0.5));
        el.style.setProperty("--py", String(e.clientY / window.innerHeight - 0.5));
      });
    };
    el.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
    };
  }, [fine, reduce]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="about-title"
      className="relative isolate flex h-[clamp(34rem,calc(100svh-7.5rem),50rem)] flex-col overflow-hidden lg:h-[clamp(36rem,calc(100svh-9.75rem),54rem)] split:block"
    >
      {/* ---------- sky ---------- */}
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #a9cade 0%, #cfe0e1 38%, #f2e3c6 72%, #f6d9b4 100%)" }} />
      <div className="absolute right-[4%] top-[12%] will-change-transform split:right-[9%] split:top-[17%]" style={drift(-26)}>
        <div className="relative h-[30vmin] w-[30vmin]">
          <span className="absolute inset-0 rounded-full bg-mustard/20" />
          <span className="absolute inset-[11%] rounded-full bg-mustard/35" />
          <span className="absolute inset-[24%] rounded-full bg-mustard" />
        </div>
      </div>
      <div className="absolute inset-x-0 top-[11%] will-change-transform" style={drift(-40)}>
        <Cloud className="absolute left-[3%] top-24 h-12 w-auto opacity-80 sm:h-14 split:left-[41%] split:top-6 split:h-16" style={{ animation: "bob 11s ease-in-out infinite 1s" }} />
        <Cloud className="absolute left-[66%] top-2 hidden h-16 w-auto opacity-90 sm:block sm:h-20 split:hidden" style={{ animation: "bob 9s ease-in-out infinite" }} />
      </div>

      {/* ---------- paper hills ---------- */}
      <PaperHills layer={(i) => ({ style: { ...drift([30, 52, 80][i]), ...(i === 1 ? { filter: "drop-shadow(0 -8px 12px rgba(27,39,66,0.18))" } : i === 2 ? { filter: "drop-shadow(0 -10px 14px rgba(17,26,48,0.3))" } : {}) } })} />

      {/* ---------- 3D: the letter blocks ---------- */}
      <div className="relative min-h-0 flex-1 split:absolute split:inset-0">
        {webgl ? (
          armed && (
            <Boundary3D fallback={<TileFallback />}>
              <HeroScene active={inView} play={introDone} progress={progress} eventSource={sectionRef} host={sectionRef} layout={split ? "split" : "stack"} instant={reduce} />
            </Boundary3D>
          )
        ) : (
          <TileFallback />
        )}
      </div>

      {/* ---------- the shop's words ---------- */}
      <div className="relative z-10 shrink-0 split:pointer-events-none split:absolute split:inset-0">
        <div className="page-container flex flex-col justify-end pb-[calc(clamp(8rem,22svh,15rem)*0.72)] sm:pb-[calc(clamp(8rem,22svh,15rem)+0.5rem)] split:h-full split:justify-center split:pb-[calc(clamp(8rem,22svh,15rem)*0.55)] split:pt-6">
          <div className="max-w-[34rem] text-ink split:max-w-[min(38rem,calc(48vw-var(--gutter)))]">
            <p className="eyebrow mb-4 hidden text-ink-soft sm:block [@media(max-height:500px)]:hidden">About ToyTale · Our story</p>
            <h1 id="about-title" className="font-display font-extrabold leading-[0.97] tracking-tight" style={{ fontSize: "clamp(2.6rem, min(6.2vw, 11svh), 6.2rem)", fontStretch: "84%" }}>
              Every toy starts a story.
            </h1>
            <p className="story-voice mt-5 max-w-[34ch] text-[clamp(1.15rem,1rem+0.45vw,1.5rem)] leading-snug text-ink-soft [@media(max-height:500px)]:hidden">
              ToyTale is an online toy store built on one idea: a toy is an opening line, and the child writes the rest.
            </p>
            <div className="pointer-events-auto mt-7 flex flex-wrap items-center gap-3 sm:gap-4 [@media(max-height:500px)]:mt-4">
              <PlayStoryButton className="inline-flex h-12 items-center gap-2.5 rounded-full bg-mustard px-6 font-display text-[0.95rem] font-bold text-ink shadow-[0_6px_0_0_#b07d1c] transition-all duration-200 hover:translate-y-[3px] hover:shadow-[0_3px_0_0_#b07d1c] active:translate-y-[6px] active:shadow-none sm:h-14 sm:px-8 sm:text-base">
                <Play className="h-5 w-5 fill-current" /> Play story mode
              </PlayStoryButton>
              <TLink
                href="/shop"
                className="inline-flex h-12 items-center rounded-full bg-bone/70 px-6 font-display text-[0.95rem] font-bold text-ink ring-2 ring-ink/25 backdrop-blur-sm transition-colors hover:bg-ink hover:text-bone hover:ring-ink sm:h-14 sm:px-8 sm:text-base"
              >
                Shop the toys
              </TLink>
            </div>
            <button type="button" onClick={() => scrollToTarget("#chapter-1", { duration: 1.6 })} className="pointer-events-auto mt-6 hidden items-center gap-2 font-display text-sm font-bold text-ink-soft underline-offset-4 hover:text-ink hover:underline sm:inline-flex [@media(max-height:560px)]:hidden">
              <ArrowDown className="h-4 w-4" /> Or read it chapter by chapter
            </button>
          </div>
        </div>
      </div>

    </section>
  );
}
