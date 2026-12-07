"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/scroll";
import { formatPKR } from "@/lib/format";
import { productOf } from "@/data/catalog";
import { SHAPE_CLASS } from "@/lib/shapes";
import { cn } from "@/lib/cn";
import { TOY_CATALOG, type CardShape } from "@/data/toys";
import { useChapterMarker } from "@/hooks/useChapterMarker";
import { useInView } from "@/hooks/useInView";
import { useFinePointer, useReducedMotion } from "@/hooks/useMediaQuery";
import { useWebGLSupport } from "@/hooks/useWebGL";
import { Boundary3D } from "@/components/three/Boundary3D";
import { AddButton } from "@/components/cart/AddButton";
import { DraggableProduct } from "@/components/cart/DraggableProduct";
import { TLink } from "@/components/shell/Transition";
import { HandNote } from "@/components/ui/HandNote";
import { SectionEdge } from "@/components/ui/SectionEdge";

const ToyViewer = dynamic(() => import("@/components/three/ToyViewer"), { ssr: false });

/** Big backdrop shapes use % radii so they can morph between characters. */
const BACKDROP_RADIUS: Record<CardShape, string> = {
  arch: "50% 50% 7% 7% / 62% 62% 7% 7%",
  squircle: "22% 22% 22% 22% / 22% 22% 22% 22%",
  pill: "50% 50% 50% 50% / 30% 30% 30% 30%",
  circle: "50% 50% 50% 50% / 50% 50% 50% 50%",
  ticket: "9% 9% 9% 32% / 9% 9% 9% 32%",
  blob: "58% 42% 55% 45% / 48% 56% 44% 52%",
};

const STEPS = TOY_CATALOG.length;

/** Chapter 03 — Meet the characters. */
export function CharactersChapter({ eyebrow = "Chapter 03 · Meet the characters", pace = 100, label = "Chapter 3: Meet the characters" }: { eyebrow?: string; pace?: number; label?: string } = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const explode = useRef(0);
  const [active, setActive] = useState(0);

  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const webgl = useWebGLSupport();
  const inView = useInView(stickyRef, "100px");
  // The 3D viewer (its own WebGL context and chunk) only starts once the section is about a screen away.
  const near = useInView(sectionRef, "900px");
  const [armed, setArmed] = useState(false);
  if (near && !armed) setArmed(true);
  const toy = TOY_CATALOG[active];
  const c = toy.character;
  useChapterMarker(sectionRef, 3, 7, "Meet the characters");

  const select = useCallback((i: number) => {
    if (i === activeRef.current) return;
    activeRef.current = i;
    setActive(i);
    // a little pop: the new toy bursts apart and snaps back together
    gsap.fromTo(
      explode,
      { current: 1 },
      { current: 0, duration: 1.6, ease: "elastic.out(1, 0.55)", overwrite: true }
    );
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section || reduce) return;
      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          select(Math.min(STEPS - 1, Math.floor(self.progress * STEPS * 0.999)));
        },
      });
    },
    { scope: sectionRef, dependencies: [reduce, select] }
  );

  const jump = (i: number) => {
    const section = sectionRef.current;
    if (!section || reduce) {
      select(i);
      return;
    }
    const top = section.getBoundingClientRect().top + window.scrollY;
    const total = section.offsetHeight - window.innerHeight;
    scrollToTarget(top + (total * (i + 0.5)) / STEPS, { duration: 1.4 });
  };

  const fallback = (
    <div className="absolute inset-0 grid place-items-center p-8">
      <div
        className={cn("relative aspect-square w-[min(24rem,80%)] overflow-hidden", SHAPE_CLASS[toy.shape])}
        style={{ backgroundColor: toy.tintHex }}
      >
        <Image src={toy.image} alt="" fill sizes="400px" className="object-cover mix-blend-multiply" />
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      id="chapter-3"
      aria-label={label}
      className="relative bg-paper"
      style={{ height: reduce ? "auto" : `${STEPS * pace + 60}svh` }}
    >
      <SectionEdge color="var(--color-paper)" />
      <div
        ref={stickyRef}
        className={cn("overflow-hidden", reduce ? "relative min-h-[100svh]" : "sticky top-0 h-[100svh]")}
      >
        {/* chapter label */}
        <div className="page-container absolute inset-x-0 top-[5.4rem] z-10 flex items-center justify-between sm:top-24">
          <p className="eyebrow text-ink-soft">{eyebrow}</p>
          <p className="eyebrow tabular-nums text-ink-soft">
            {String(active + 1).padStart(2, "0")} / {String(STEPS).padStart(2, "0")}
          </p>
        </div>

        <div className="page-container grid h-full grid-rows-[minmax(0,42fr)_minmax(0,58fr)] gap-2 pb-24 pt-28 sm:pb-32 lg:grid-cols-[1.15fr_1fr] lg:grid-rows-1 lg:gap-14 lg:pb-28 lg:pt-28">
          {/* ------------ 3D stage ------------ */}
          <div ref={stageRef} className="relative min-h-0">
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 aspect-square h-[92%] max-w-full -translate-x-[46%] -translate-y-[48%] opacity-40 transition-[border-radius,background-color] duration-[900ms] ease-out-expo"
              style={{ borderRadius: BACKDROP_RADIUS[toy.shape], backgroundColor: toy.accentHex }}
            />
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 aspect-square h-[92%] max-w-full -translate-x-1/2 -translate-y-1/2 transition-[border-radius,background-color] duration-[900ms] ease-out-expo"
              style={{ borderRadius: BACKDROP_RADIUS[toy.shape], backgroundColor: toy.tintHex }}
            />
            <div className="absolute inset-0" data-cursor={fine ? "Turn" : undefined}>
              {webgl && armed ? (
                <Boundary3D fallback={fallback}>
                  <ToyViewer
                    active={inView}
                    variant={toy.variant}
                    explode={explode}
                    accent={toy.accentHex}
                    interactive={fine}
                    eventSource={stageRef}
                  />
                </Boundary3D>
              ) : (
                fallback
              )}
            </div>
            <p className="pointer-events-none absolute bottom-0 right-0 hidden max-w-[15rem] text-right text-sm leading-snug text-ink-soft lg:block">
              <span className="font-bold">Storybook sketch</span> · a 3D drawing, not the real toy. Drag it round.
            </p>
          </div>

          {/* ------------ character card ------------ */}
          <div className="relative flex min-h-0 flex-col justify-center">
            <div key={toy.id} className="fade-up flex flex-col gap-3 sm:gap-4">
              <div className="flex items-center gap-3">
                <span
                  className="eyebrow rounded-full px-3 py-1.5 text-bone"
                  style={{ backgroundColor: `color-mix(in srgb, ${toy.accentHex} 84%, #1b2742)` }}
                >
                  Ages {toy.ageLabel}
                </span>
                <span className="story-voice text-[1.6rem] leading-none text-ink-soft">{c.role}</span>
              </div>

              <h3
                className="font-display font-extrabold leading-[0.85] tracking-tight"
                style={{ fontSize: "clamp(3.6rem, min(10vw, 15svh), 8.5rem)", fontStretch: "80%" }}
              >
                {c.name}
              </h3>

              <p className="body hidden max-w-xl text-ink-soft sm:block [@media(max-height:700px)]:hidden">{c.intro}</p>

              <div
                className="relative w-fit max-w-full rounded-[1.6rem] rounded-bl-md px-5 py-3 font-display text-lg font-bold leading-snug sm:text-xl"
                style={{ backgroundColor: toy.tintHex }}
              >
                “{c.catchphrase}”
              </div>

              <dl className="hidden grid-cols-2 gap-x-8 gap-y-3 sm:grid [@media(max-height:800px)]:hidden">
                {c.traits.map((t) => (
                  <div key={t.label}>
                    <dt className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-ink-soft">
                      {t.label}
                    </dt>
                    <dd className="mt-1.5 h-2 rounded-full bg-ink/10">
                      <span
                        className="bar-grow block h-full rounded-full"
                        style={{ ["--w" as string]: `${t.value * 20}%`, backgroundColor: toy.accentHex }}
                      />
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="hidden text-sm text-ink-soft lg:block [@media(max-height:800px)]:hidden">
                <span className="font-bold text-ink">Loves:</span> {c.likes}{" "}
                <span className="font-bold text-ink">Nemesis:</span> {c.nemesis}
              </p>

              {/* the real toy */}
              <div className="mt-1 flex items-center gap-4 sm:mt-2">
                <div className="relative -rotate-2">
                  <span className="absolute -top-2 left-1/2 z-10 h-4 w-12 -translate-x-1/2 rotate-2 bg-mustard/70" aria-hidden="true" />
                  <DraggableProduct
                    product={productOf(toy)}
                    label="Drag me"
                    className="rounded-2xl bg-bone p-2 shadow-lift"
                  >
                    <div
                      className={cn("relative h-24 w-24 overflow-hidden sm:h-28 sm:w-28 [@media(max-height:760px)]:h-20 [@media(max-height:760px)]:w-20", SHAPE_CLASS[toy.shape])}
                      style={{ backgroundColor: toy.tintHex }}
                    >
                      <Image
                        src={toy.image}
                        alt={`${toy.name}, photographed`}
                        fill
                        sizes="120px"
                        draggable={false}
                        className="pointer-events-none object-cover mix-blend-multiply"
                      />
                    </div>
                  </DraggableProduct>
                </div>
                <div className="min-w-0">
                  <p className="eyebrow text-ink-soft">The real toy</p>
                  <p className="font-display text-lg font-extrabold leading-tight">{toy.name}</p>
                  <p className="text-sm text-ink-soft">{formatPKR(productOf(toy).salePrice ?? productOf(toy).price)}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <AddButton product={productOf(toy)} />
                    <TLink
                      href={`/product/${toy.slug}`}
                      className="group inline-flex items-center gap-1.5 font-display text-sm font-bold underline-offset-4 hover:underline"
                    >
                      Meet {c.name}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </TLink>
                  </div>
                </div>
                <div className="hidden xl:block [@media(max-height:800px)]:hidden">
                  <HandNote arrow="down-left" className="text-clay-deep">
                    grab me, drop me in the box
                  </HandNote>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* cast strip */}
        <div className="absolute inset-x-0 bottom-[max(1.5rem,4svh)] z-10 hidden justify-center sm:flex lg:justify-start lg:pl-[max(var(--gutter),calc((100vw-var(--content-max))/2))]">
          <ul className="flex items-center gap-2 rounded-full bg-bone/85 p-1.5 shadow-paper backdrop-blur">
            {TOY_CATALOG.map((t, i) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => jump(i)}
                  aria-label={`Show ${t.character.name}, ${t.character.role}`}
                  aria-current={i === active}
                  className={cn(
                    "relative block h-11 w-11 overflow-hidden rounded-full ring-2 transition-all duration-300 ease-spring",
                    i === active ? "scale-110 ring-ink" : "opacity-70 ring-transparent hover:opacity-100"
                  )}
                  style={{ backgroundColor: t.tintHex }}
                >
                  <Image src={t.image} alt="" fill sizes="44px" className="object-cover mix-blend-multiply" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
