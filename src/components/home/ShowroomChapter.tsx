"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { AGE_CHAPTERS, TOY_CATALOG, chapterById } from "@/data/toys";
import { cn } from "@/lib/cn";
import { wash } from "@/lib/color";
import { fitTransform } from "@/lib/product";
import { useChapterMarker } from "@/hooks/useChapterMarker";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { productOf } from "@/data/catalog";
import { DraggableProduct } from "@/components/cart/DraggableProduct";
import { AddButton } from "@/components/cart/AddButton";
import { PriceBlock } from "@/components/product/PriceBlock";
import { ProductMedia } from "@/components/product/ProductMedia";
import { StageShape } from "@/components/product/StageShape";
import { useQuickLook } from "@/components/product/QuickLook";
import { Button } from "@/components/ui/Button";
import { SectionEdge } from "@/components/ui/SectionEdge";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TLink } from "@/components/shell/Transition";

const IDS = TOY_CATALOG.map((t) => t.id);
const wrap = (i: number) => (i + TOY_CATALOG.length) % TOY_CATALOG.length;

const slide = {
  enter: (d: number) => ({ x: d * 72, opacity: 0, scale: 0.94, rotate: d * 2.5 }),
  center: { x: 0, opacity: 1, scale: 1, rotate: 0 },
  exit: (d: number) => ({ x: d * -72, opacity: 0, scale: 0.94, rotate: d * -2.5 }),
};

/**
 * Chapter 04: the showroom. One toy at a time, big, on a stage that takes the toy's own
 * colour. The whole section washes to match; flick through with the arrows, the rail or a swipe.
 */
export function ShowroomChapter({ eyebrow = "Chapter 04 · The showroom", title = "Six toys. Pick one up.", intro = "Flick through the six story toys, take a closer look, then drag one onto the cart chest. Or just tap the plus." }: { eyebrow?: string; title?: string; intro?: string } = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [[active, dir], setState] = useState<[number, number]>([0, 0]);
  const reduce = useReducedMotion();
  const { open } = useQuickLook();
  useChapterMarker(sectionRef, 4, 7, "The showroom");

  const toy = TOY_CATALOG[active];
  const chapter = chapterById(toy.ageGroup);
  const bg = wash(toy.tintHex, 46);

  const step = useCallback((d: number) => setState(([cur]) => [wrap(cur + d), d]), []);
  const pick = (i: number) => setState(([cur]) => [i, i > cur ? 1 : -1]);

  const touch = useRef<{ x: number; y: number } | null>(null);

  return (
    <section
      ref={sectionRef}
      id="chapter-4"
      aria-label="Chapter 4: The showroom"
      className="relative section-y transition-colors duration-[900ms] ease-out"
      style={{ backgroundColor: bg }}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === "INPUT") return;
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
    >
      <SectionEdge color={bg} position="top" />

      <div className="page-container">
        <SectionHeader
          eyebrow={eyebrow}
          title={title}
          intro={intro}
          introClassName="max-w-[46ch]"
        />

        <div
          className="mt-16 grid items-center gap-12 lg:mt-20 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,1fr)] lg:gap-20 xl:gap-28"
          role="group"
          aria-roledescription="carousel"
          aria-label="The six toys, one at a time"
        >
          {/* ------------------------------------------------------------ the stage */}
          <div className="relative mx-auto w-full max-w-[40rem]" data-reveal="scale">
            <div
              className="relative isolate aspect-square overflow-hidden rounded-[2.6rem] shadow-lift ring-1 ring-ink/5 transition-colors duration-[900ms] ease-out"
              style={{ backgroundColor: toy.tintHex, touchAction: "pan-y" }}
              onPointerDown={(e) => {
                touch.current = e.pointerType === "touch" ? { x: e.clientX, y: e.clientY } : null;
              }}
              onPointerUp={(e) => {
                const s = touch.current;
                touch.current = null;
                if (!s || document.body.classList.contains("is-dragging")) return;
                const dx = e.clientX - s.x;
                if (Math.abs(dx) > 48 && Math.abs(e.clientY - s.y) < 40) step(dx < 0 ? 1 : -1);
              }}
            >
              {/* the backdrop shape morphs from one toy's silhouette to the next */}
              <StageShape shape={toy.shape} tint={toy.tintHex} strength={36} />

              <AnimatePresence initial={false} custom={dir} mode="popLayout">
                <motion.div
                  key={toy.id}
                  custom={dir}
                  variants={slide}
                  initial={reduce ? false : "enter"}
                  animate="center"
                  exit={reduce ? { opacity: 0 } : "exit"}
                  transition={{ type: "spring", stiffness: 190, damping: 26, mass: 0.9 }}
                  className="absolute inset-0 mix-blend-multiply"
                >
                  <DraggableProduct product={productOf(toy)} label="Drag" className="absolute inset-0">
                    <Image
                      src={toy.image}
                      alt={`${toy.name}, a wooden toy for ages ${toy.ageLabel}`}
                      fill
                      sizes="(min-width: 1024px) 40rem, 92vw"
                      loading={active === 0 ? "eager" : "lazy"}
                      draggable={false}
                      className="pointer-events-none object-cover"
                      style={{ transform: fitTransform(toy.focus, 1.04) }}
                    />
                  </DraggableProduct>
                </motion.div>
              </AnimatePresence>

              <div className="pointer-events-none absolute inset-x-6 top-6 flex items-center justify-between">
                <span className="rounded-full bg-bone/90 px-4 py-2 font-display text-sm font-extrabold tabular-nums shadow-paper backdrop-blur-sm">
                  {toy.no} / {String(TOY_CATALOG.length).padStart(2, "0")}
                </span>
                <span className="rounded-full bg-bone/90 px-4 py-2 font-display text-xs font-bold shadow-paper backdrop-blur-sm">
                  {chapter.collection}
                </span>
              </div>

              <div className="absolute inset-x-6 bottom-6 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous toy"
                  className="grid h-12 w-12 place-items-center rounded-full bg-bone/90 shadow-paper backdrop-blur-sm transition-all hover:bg-ink hover:text-bone active:scale-90"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => open(toy.id, IDS)}
                  aria-label={`Quick look: ${toy.name}`}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-bone/90 px-5 font-display text-sm font-bold shadow-paper backdrop-blur-sm transition-all hover:bg-ink hover:text-bone"
                >
                  <Expand className="h-4 w-4" />
                  Quick look
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next toy"
                  className="grid h-12 w-12 place-items-center rounded-full bg-bone/90 shadow-paper backdrop-blur-sm transition-all hover:bg-ink hover:text-bone active:scale-90"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          {/* ---------------------------------------------------------- the details */}
          <div className="min-w-0" data-reveal>
            <div key={toy.id} className="fade-up" aria-live="polite">
              <p className="eyebrow flex items-center gap-2.5 text-ink-soft">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: `color-mix(in srgb, ${toy.accentHex} 84%, #1b2742)` }}
                />
                No. {toy.no} · {chapter.kicker}
              </p>
              <h3 className="display-lg mt-5">{toy.name}</h3>
              <p className="lead-sm mt-5 text-ink-soft">
                {toy.character.name}, {toy.character.role.toLowerCase()}. {toy.tagline}
              </p>
              <p className="body-lg mt-6 max-w-[44ch] text-ink/80">{toy.storyLine}</p>

              <dl className="mt-9 grid grid-cols-3 gap-6 border-y border-ink/12 py-6">
                <div>
                  <dt className="eyebrow text-ink-soft">Ages</dt>
                  <dd className="mt-2.5 font-display font-bold leading-snug">{toy.ageLabel}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-ink-soft">Made of</dt>
                  <dd className="mt-2.5 font-display font-bold leading-snug">{toy.material}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-ink-soft">In the box</dt>
                  <dd className="mt-2.5 font-display font-bold leading-snug">{toy.piecesLabel}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-9">
              <div className="flex flex-wrap items-center justify-between gap-5">
                <PriceBlock product={productOf(toy)} size="lg" />
                <AddButton product={productOf(toy)} variant="pill" label="Add to cart" tone="dark" />
              </div>
            </div>
            <TLink
              href={`/product/${toy.slug}`}
              className="group mt-9 inline-flex items-center gap-2 font-display font-bold underline-offset-4 hover:underline"
            >
              See {toy.character.name}&rsquo;s full page
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </TLink>
          </div>
        </div>

        {/* ------------------------------------------------------- the rail */}
        <div className="mt-20 lg:mt-24" data-reveal>
          <div className="flex items-end justify-between gap-6">
            <p className="eyebrow text-ink-soft">All six, laid out</p>
            <p className="hidden text-sm text-ink-soft sm:block">Use the arrow keys, swipe, or tap a toy.</p>
          </div>
          <ul
            className="no-scrollbar -mx-[var(--gutter)] mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[var(--gutter)] pb-4 pt-3 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-0"
            aria-label="Choose a toy"
          >
            {TOY_CATALOG.map((t, i) => {
              const on = i === active;
              return (
                <li key={t.id} className="w-[8.5rem] shrink-0 snap-start sm:w-[10rem] lg:w-auto">
                  <button
                    type="button"
                    onClick={() => pick(i)}
                    aria-pressed={on}
                    aria-label={`Show ${t.name}`}
                    className={cn(
                      "group/rail block w-full text-left transition-all duration-500 ease-out-expo",
                      on ? "-translate-y-1.5" : "opacity-75 hover:-translate-y-1 hover:opacity-100"
                    )}
                  >
                    <span
                      className={cn(
                        "block overflow-hidden rounded-[1.4rem] ring-2 ring-offset-[3px] ring-offset-transparent transition-all duration-500",
                        on ? "shadow-lift ring-ink" : "ring-transparent group-hover/rail:ring-ink/25"
                      )}
                    >
                      <ProductMedia product={productOf(t)} sizes="(min-width: 1024px) 190px, 160px" shapeScale={0.92} />
                    </span>
                    <span className="mt-4 block font-display text-[0.95rem] font-extrabold leading-tight">
                      {t.character.name}
                    </span>
                    <span className="mt-1 block text-[0.85rem] leading-snug text-ink-soft">{t.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-x-10 gap-y-6 border-t border-ink/12 pt-10 lg:mt-20">
          <p className="lead-sm max-w-[40ch] text-ink-soft" data-reveal>
            Three chapters of childhood: {AGE_CHAPTERS.map((c) => c.collection).join(", ").replace(/, ([^,]*)$/, " and $1")}.
          </p>
          <div data-reveal data-reveal-delay="0.1">
            <Button href="/collections" size="lg" variant="ink" data-cursor="Go">
              Shop the collections
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
