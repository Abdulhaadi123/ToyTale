"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Banknote, RotateCcw, Truck } from "lucide-react";
import { useCatalog, useSettings } from "@/components/backend/CatalogProvider";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { contentTokens, type HeroContent } from "@/data/content";
import { expandTokens } from "@/lib/richtext";
import { SPLIT_QUERY } from "@/lib/layout";
import { formatPKR } from "@/lib/format";
import { scrollToTarget } from "@/lib/scroll";
import { useSectionProgress } from "@/hooks/useSectionProgress";
import { useInView } from "@/hooks/useInView";
import { useFinePointer, useMediaQuery, useReducedMotion } from "@/hooks/useMediaQuery";
import { useWebGLSupport } from "@/hooks/useWebGL";
import { useUIStore } from "@/store/useUIStore";
import { Boundary3D } from "@/components/three/Boundary3D";
import { Cloud, PaperHills, TileFallback } from "@/components/home/HeroScenery";
import { ProductThumb } from "@/components/product/ProductThumb";
import { TLink } from "@/components/shell/Transition";
import { Button } from "@/components/ui/Button";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

const CHIP_ICONS = [Banknote, Truck, RotateCcw] as const;

/** Each layer drifts with the pointer and slides as the page scrolls. Plain CSS variables: `--px/--py` (pointer), `--p` (scroll). */
const layer = (x: number, scroll: number) => ({
  transform: `translate3d(calc(var(--px, 0) * ${x}px), calc(var(--py, 0) * ${x * 0.5}px + var(--p, 0) * ${scroll}px), 0)`,
  transition: "transform 900ms cubic-bezier(0.16, 1, 0.3, 1)",
});

/**
 * The home page's opening scene: the storybook sky, the paper hills and the tumbling "ToyTale" blocks, with the
 * words of a shop. Scroll and the camera flies over the blocks while the copy lifts away; move the pointer and the
 * layers drift. The 3D loads once the browser is idle, so the headline and buttons are on screen first.
 */
export function HomeHero({ copy }: { copy: HeroContent }) {
  const catalog = useCatalog();
  const settings = useSettings();
  const live = useBackendLive();
  const words = (text: string) => expandTokens(text, contentTokens(settings, live));
  const sectionRef = useRef<HTMLElement>(null);
  const webgl = useWebGLSupport();
  const inView = useInView(sectionRef, "0px");
  const introDone = useUIStore((s) => s.introDone);
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const split = useMediaQuery(SPLIT_QUERY, false);
  const roomy = useMediaQuery("(min-width: 640px) and (min-height: 560px)", false);
  const [armed, setArmed] = useState(false);
  const progress = useSectionProgress(sectionRef);

  // The headline and the buttons are on screen first. The 3D (about 270 KB of code and a graphics context) starts once the page
  // has finished loading and the browser has nothing better to do, so it never competes with the first paint or the first tap.
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let gone = false;
    let idle = 0;
    let timer = 0;
    const arm = () => {
      if (gone) return;
      if (w.requestIdleCallback) idle = w.requestIdleCallback(() => !gone && setArmed(true), { timeout: 2500 });
      else timer = window.setTimeout(() => !gone && setArmed(true), 1000);
    };
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => {
      gone = true;
      window.removeEventListener("load", arm);
      if (idle && w.cancelIdleCallback) w.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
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

  const picks = catalog.pick(copy.picks);

  return (
    <section
      ref={sectionRef}
      id="top"
      data-hero
      data-go={introDone ? "" : undefined}
      aria-labelledby="home-title"
      className={reduce ? "relative h-[100svh]" : "relative h-[140svh] split:h-[165svh]"}
    >
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden split:block">
        {/* ---------- sky ---------- */}
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #a9cade 0%, #cfe0e1 38%, #f2e3c6 72%, #f6d9b4 100%)" }} />
        <div className="absolute inset-0 opacity-0" style={{ background: "linear-gradient(180deg, #8d9fc4 0%, #d9a8a0 60%, #eeb98e 100%)", opacity: "calc(var(--p, 0) * 0.55)" }} />
        <div className="absolute right-[4%] top-[12%] will-change-transform split:right-[9%] split:top-[17%]" style={layer(-26, -30)}>
          <div className="relative h-[30vmin] w-[30vmin]">
            <span className="absolute inset-0 rounded-full bg-mustard/20" />
            <span className="absolute inset-[11%] rounded-full bg-mustard/35" />
            <span className="absolute inset-[24%] rounded-full bg-mustard" />
          </div>
        </div>
        <div className="absolute inset-x-0 top-[11%] will-change-transform" style={layer(-40, -50)}>
          <Cloud className="absolute left-[3%] top-24 h-12 w-auto opacity-80 sm:h-14 split:left-[41%] split:top-6 split:h-16" style={{ animation: "bob 11s ease-in-out infinite 1s" }} />
          <Cloud className="absolute left-[66%] top-2 hidden h-16 w-auto opacity-90 sm:block sm:h-20 split:hidden" style={{ animation: "bob 9s ease-in-out infinite" }} />
        </div>

        {/* ---------- paper hills ---------- */}
        <PaperHills layer={(i) => ({ style: { ...layer([30, 52, 80][i], [20, 55, 95][i]), ...(i === 1 ? { filter: "drop-shadow(0 -8px 12px rgba(27,39,66,0.18))" } : i === 2 ? { filter: "drop-shadow(0 -10px 14px rgba(17,26,48,0.3))" } : {}) } })} />

        {/* ---------- 3D: the letter blocks ---------- */}
        <div className="relative min-h-0 flex-1 split:absolute split:inset-0">
          {webgl ? (
            armed && (
              <Boundary3D fallback={<TileFallback right />}>
                <HeroScene active={inView} play={introDone} progress={progress} eventSource={sectionRef} host={sectionRef} layout={split ? "split" : "stack"} instant={reduce} />
              </Boundary3D>
            )
          ) : (
            <TileFallback right />
          )}
        </div>

        {/* ---------- the shop's words ---------- */}
        <div className="relative z-10 shrink-0 split:pointer-events-none split:absolute split:inset-0" style={{ opacity: "calc(1 - var(--p, 0) * 2.4)", transform: "translateY(calc(var(--p, 0) * -64px))" }}>
          <div className="page-container flex flex-col justify-end pb-[calc(clamp(8rem,22svh,15rem)+0.5rem)] split:h-full split:justify-center split:pb-[calc(clamp(8rem,22svh,15rem)*0.62)] split:pt-[calc(var(--safe-top)+0.5rem)]">
            <div className="max-w-[34rem] text-ink split:max-w-[min(38rem,calc(48vw-var(--gutter)))]">
              {/* The opening words use a plain CSS entrance (not the GSAP reveals), so the headline paints with the first frame. */}
              <p className="eyebrow rise mb-5 hidden text-ink-soft sm:block [@media(max-height:500px)]:hidden" style={{ ["--d" as string]: "0.1s" }}>
                {words(copy.eyebrow)}
              </p>
              <h1
                id="home-title"
                className="rise font-display font-extrabold leading-[0.95] tracking-tight"
                style={{ fontSize: "clamp(2.5rem, min(6vw, 10.5svh), 6.2rem)", fontStretch: "84%", ["--d" as string]: "0.15s" }}
              >
                {words(copy.title)}
              </h1>
              <p className="rise story-voice mt-6 max-w-[34ch] text-[clamp(1.15rem,1rem+0.45vw,1.5rem)] leading-snug text-ink-soft [@media(max-height:500px)]:hidden" style={{ ["--d" as string]: "0.35s" }}>
                {words(copy.subtitle)}
              </p>
              <div className="rise pointer-events-auto mt-8 flex flex-wrap items-center gap-3 sm:gap-4 [@media(max-height:500px)]:mt-5" style={{ ["--d" as string]: "0.5s" }}>
                <Button href={copy.primaryHref} variant="mustard" size={roomy ? "lg" : "md"} icon={roomy ? <ArrowRight className="h-5 w-5" /> : undefined} data-cursor="Shop">
                  {words(copy.primaryLabel)}
                </Button>
                {copy.secondaryLabel && (
                  <span className="inline-flex [@media(max-height:500px)]:hidden">
                    <Button onClick={() => scrollToTarget("#shop-by-age", { duration: 1.8 })} variant="ghost" size={roomy ? "lg" : "md"}>
                      {words(copy.secondaryLabel)}
                    </Button>
                  </span>
                )}
              </div>
              <ul className="rise pointer-events-auto mt-6 hidden flex-wrap gap-x-6 gap-y-2 text-[0.88rem] font-semibold text-ink/80 sm:flex [@media(max-height:560px)]:hidden" style={{ ["--d" as string]: "0.65s" }}>
                {copy.chips.map((chip, i) => {
                  const Icon = CHIP_ICONS[i % CHIP_ICONS.length];
                  return (
                    <li key={`${i}-${chip}`} className="flex items-center gap-2">
                      <Icon className="h-[1.1rem] w-[1.1rem] text-sage-deep" /> {words(chip)}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* ---------- three toys, ready to buy (wide screens: they sit on the hills) ---------- */}
        <ul className="absolute bottom-5 left-[var(--gutter)] z-10 hidden gap-3 split:flex xl:left-[max(var(--gutter),calc((100vw-var(--content-max))/2))]" aria-label="Popular toys" style={{ opacity: "calc(1 - var(--p, 0) * 3)" }}>
          {picks.map((p) => (
            <li key={p.id}>
              <TLink href={`/product/${p.slug}`} data-cursor="View" className="group flex w-[13.5rem] items-center gap-3 rounded-2xl bg-bone/95 p-2 pr-4 shadow-lift ring-1 ring-ink/5 transition-transform duration-300 hover:-translate-y-1" aria-label={`${p.name}, ${formatPKR(p.salePrice ?? p.price)}`}>
                <span className="block w-14 shrink-0 overflow-hidden rounded-xl">
                  <ProductThumb product={p} sizes="56px" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-[0.82rem] font-bold leading-tight">{p.name}</span>
                  <span className="block font-display text-[0.9rem] font-extrabold">{formatPKR(p.salePrice ?? p.price)}</span>
                </span>
              </TLink>
            </li>
          ))}
        </ul>

        <p className="absolute inset-x-0 bottom-4 z-10 hidden justify-center eyebrow text-bone/70 sm:flex split:hidden" aria-hidden="true">
          Scroll
        </p>
      </div>
    </section>
  );
}
