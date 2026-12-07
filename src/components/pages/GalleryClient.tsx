"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { trapFocus } from "@/lib/focus";
import { cn } from "@/lib/cn";
import {
  AGE_CHAPTERS,
  TOY_CATALOG,
  chapterById,
  type AgeGroupId,
  type ToyProduct,
} from "@/data/toys";
import { productOf } from "@/data/catalog";
import { AddButton } from "@/components/cart/AddButton";
import { ProductMedia } from "@/components/product/ProductMedia";
import { Button } from "@/components/ui/Button";
import { TLink } from "@/components/shell/Transition";
import { StoryViewer } from "./StoryViewer";

const CLOSE_UP_ZOOM = 2.3;

interface Tile {
  id: string;
  toy: ToyProduct;
  kind: "photo" | "closeup";
  closeUp?: { x: number; y: number; zoom: number };
  /** short label shown on the picture */
  label: string;
  /** the sentence in the viewer */
  caption: string;
}

interface Spread {
  toy: ToyProduct;
  tiles: Tile[];
}

/** One spread per toy: the photograph, then two close-ups taken from its hotspots. */
function buildSpreads(): Spread[] {
  return TOY_CATALOG.map((toy) => ({
    toy,
    tiles: [
      {
        id: `${toy.id}-photo`,
        toy,
        kind: "photo" as const,
        label: "The toy",
        caption: `${toy.character.name}, the ${toy.name}. ${toy.tagline}`,
      },
      ...toy.hotspots.slice(0, 2).map((h, i) => ({
        id: `${toy.id}-closeup-${i}`,
        toy,
        kind: "closeup" as const,
        closeUp: { x: h.x, y: h.y, zoom: CLOSE_UP_ZOOM },
        label: h.label,
        caption: `${h.label}. ${h.note}`,
      })),
    ],
  }));
}

function altFor(tile: Tile) {
  return tile.kind === "photo"
    ? `${tile.toy.name}, photographed`
    : `Close-up of ${tile.toy.name}: ${tile.label}`;
}

/* ---------------------------------------------------------------- story promo */

function StoryPromo({ onPlay }: { onPlay: (frame: number) => void }) {
  return (
    <section aria-labelledby="story-mode-title" className="page-container">
      <div className="relative overflow-hidden rounded-[2.25rem] bg-ink text-bone sm:rounded-[3rem]">
        <div className="grid gap-14 p-8 sm:p-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-20 lg:p-16">
          <div className="min-w-0">
            <p className="eyebrow text-mustard" data-reveal>
              Story mode
            </p>
            <h2 id="story-mode-title" className="display-lg mt-6 max-w-[12ch]" data-reveal="lines">
              A story in six toys.
            </h2>
            <p className="lead-sm mt-6 max-w-[34ch] text-sky" data-reveal data-reveal-delay="0.1">
              Tap the right side to go on, the left to go back. Hold to pause, swipe down when you
              are done. Each toy gets a frame, and its character does the talking.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-5" data-reveal data-reveal-delay="0.18">
              <Button
                variant="mustard"
                icon={<Play className="h-4 w-4 fill-current" />}
                onClick={() => onPlay(0)}
                data-cursor="Play"
              >
                Play the story
              </Button>
              <span className="text-sm text-bone/60">Eight frames, under a minute.</span>
            </div>
          </div>

          <div className="min-w-0" data-reveal data-reveal-delay="0.1">
            <p className="eyebrow text-bone/60">Or start with a toy</p>
            <ul className="mt-7 grid grid-cols-3 gap-x-5 gap-y-9 sm:grid-cols-6 lg:grid-cols-3">
              {TOY_CATALOG.map((toy, i) => (
                <li key={toy.id}>
                  <button
                    type="button"
                    onClick={() => onPlay(i + 1)}
                    aria-label={`Play the story from ${toy.character.name}`}
                    data-cursor="Play"
                    className="group flex w-full flex-col items-center gap-3.5 rounded-2xl text-center"
                  >
                    <span
                      className="block w-[min(100%,6.5rem)] rounded-full p-[3px] transition-transform duration-500 ease-spring group-hover:scale-[1.06]"
                      style={{
                        background: `conic-gradient(from 200deg, ${toy.accentHex}, ${toy.tintHex}, ${toy.accentHex})`,
                      }}
                    >
                      <span className="block rounded-full bg-ink p-[3px]">
                        <ProductMedia product={productOf(toy)} sizes="104px" className="rounded-full" shapeScale={0.9} />
                      </span>
                    </span>
                    <span className="font-display text-[0.95rem] font-bold leading-tight">
                      {toy.character.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- tiles */

function TileButton({
  tile,
  onOpen,
  className,
  sizes,
}: {
  tile: Tile;
  onOpen: () => void;
  className?: string;
  sizes: string;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open picture: ${tile.caption}`}
      data-cursor="Open"
      className={cn(
        "group/media relative block w-full overflow-hidden rounded-[1.75rem] text-left shadow-paper ring-1 ring-ink/5 transition-[transform,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:shadow-lift sm:rounded-[2rem]",
        className
      )}
    >
      <ProductMedia
        product={productOf(tile.toy)}
        sizes={sizes}
        closeUp={tile.closeUp}
        alt={altFor(tile)}
        hoverZoom
        className="rounded-none"
      />
      <span className="pointer-events-none absolute bottom-4 left-4 max-w-[calc(100%-2rem)] truncate rounded-full bg-bone/92 px-3.5 py-1.5 font-display text-xs font-extrabold tracking-wide shadow-paper backdrop-blur-sm">
        {tile.label}
      </span>
    </button>
  );
}

function SpreadBlock({
  spread,
  flip,
  onOpen,
}: {
  spread: Spread;
  flip: boolean;
  onOpen: (tileId: string) => void;
}) {
  const { toy, tiles } = spread;
  const chapter = chapterById(toy.ageGroup);
  const [photo, ...details] = tiles;
  return (
    <section aria-label={`${toy.character.name}, the ${toy.name}`}>
      <header className="mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-5" data-reveal>
        <div>
          <p className="eyebrow flex items-center gap-2.5 text-ink-soft">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: toy.accentHex }} />
            No. {toy.no} · {chapter.collection} · Ages {toy.ageLabel}
          </p>
          <h3 className="display-md mt-4">{toy.character.name}</h3>
        </div>
        <TLink
          href={`/product/${toy.slug}`}
          className="group inline-flex items-center gap-2 font-display text-[0.95rem] font-bold underline-offset-[6px] hover:underline"
        >
          Meet {toy.character.name}
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </TLink>
      </header>

      <ul className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 lg:gap-8" data-reveal>
        <li className={cn("col-span-2", flip ? "lg:order-2 lg:col-start-2 lg:row-span-2" : "lg:col-start-1 lg:row-span-2")}>
          <TileButton
            tile={photo}
            onOpen={() => onOpen(photo.id)}
            sizes="(min-width: 1024px) 1080px, 100vw"
          />
        </li>
        {details.map((tile, i) => (
          <li
            key={tile.id}
            className={cn(
              "col-span-1",
              flip ? "lg:col-start-1" : "lg:col-start-3",
              // two stacked details beside the big photograph
              i === 0 ? "lg:row-start-1" : "lg:row-start-2"
            )}
          >
            <TileButton tile={tile} onOpen={() => onOpen(tile.id)} sizes="(min-width: 1024px) 1000px, 100vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------- the page */

/** The Picture Book: story mode up top, then a spread per toy, with a keyboard-friendly viewer. */
export function GalleryClient() {
  const spreads = useMemo(() => buildSpreads(), []);
  const [filter, setFilter] = useState<"all" | AgeGroupId>("all");
  const [open, setOpen] = useState<number | null>(null);
  const [story, setStory] = useState<number | null>(null);

  const shownSpreads = useMemo(
    () => spreads.filter((s) => filter === "all" || s.toy.ageGroup === filter),
    [spreads, filter]
  );
  const shown = useMemo(() => shownSpreads.flatMap((s) => s.tiles), [shownSpreads]);

  const isOpen = open !== null;
  const current = open !== null ? shown[open] : null;
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (d: number) => setOpen((i) => (i === null ? i : (i + d + shown.length) % shown.length)),
    [shown.length]
  );

  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    lockScroll();
    const t = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 60);
    return () => {
      window.clearTimeout(t);
      unlockScroll();
      opener?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Tab" && dialogRef.current) trapFocus(e, dialogRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close, step]);

  const filters = [
    { id: "all" as const, label: "Everything", n: spreads.length * 3 },
    ...AGE_CHAPTERS.map((c) => ({
      id: c.id,
      label: c.collection.replace(/^The /, ""),
      n: spreads.filter((s) => s.toy.ageGroup === c.id).length * 3,
    })),
  ];

  const openTile = (tileId: string) => {
    const i = shown.findIndex((t) => t.id === tileId);
    if (i >= 0) setOpen(i);
  };

  return (
    <>
      <StoryPromo onPlay={setStory} />

      {/* ----------------------------------------------------------- toolbar */}
      <div className="page-container mt-[var(--section-y-sm)]">
        <div className="flex flex-col gap-4 rounded-[1.75rem] bg-bone p-2.5 shadow-paper ring-1 ring-ink/8 sm:flex-row sm:items-center sm:justify-between sm:rounded-full sm:pl-3">
          <div
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto"
            role="group"
            aria-label="Show pictures for a chapter"
          >
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={cn(
                  "flex h-11 shrink-0 items-center gap-2.5 rounded-full pl-5 pr-3 font-display text-sm font-bold transition-colors duration-300",
                  filter === f.id ? "bg-ink text-bone" : "hover:bg-ink/8"
                )}
              >
                {f.label}
                <span
                  className={cn(
                    "grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs",
                    filter === f.id ? "bg-mustard text-ink" : "bg-ink/10"
                  )}
                >
                  {f.n}
                </span>
              </button>
            ))}
          </div>
          <p className="px-4 text-sm text-ink-soft sm:px-5" aria-live="polite">
            {shown.length} pictures · tap one to look closer
          </p>
        </div>
      </div>

      {/* ----------------------------------------------------------- spreads */}
      <div className="page-container mt-[var(--section-y-sm)] flex flex-col gap-[clamp(5rem,9vw,8.5rem)]">
        {shownSpreads.map((s, i) => (
          <SpreadBlock key={s.toy.id} spread={s} flip={i % 2 === 1} onOpen={openTile} />
        ))}
      </div>

      {/* ------------------------------------------------------------ viewer */}
      {current && (
        <div
          ref={dialogRef}
          className="fixed inset-0 z-[90] flex flex-col bg-ink-deep/95 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Picture viewer"
          onClick={close}
        >
          <div
            className="flex items-center justify-between px-[var(--gutter)] py-4 text-bone"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="eyebrow">
              {open! + 1} / {shown.length}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="Close viewer"
              className="grid h-11 w-11 place-items-center rounded-full bg-bone/10 transition-colors hover:bg-bone hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="relative min-h-0 flex-1"
            onPointerDown={(e) => {
              swipe.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={(e) => {
              const s = swipe.current;
              swipe.current = null;
              if (!s) return;
              const dx = e.clientX - s.x;
              const dy = e.clientY - s.y;
              if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                step(-1);
              }}
              aria-label="Previous picture"
              className="absolute left-3 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-bone/10 text-bone transition-colors hover:bg-bone hover:text-ink sm:left-8"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <div
              className="absolute inset-0 grid place-items-center px-4 py-2 sm:px-28"
              style={{ containerType: "size" }}
            >
              <div
                key={current.id}
                className="fade-up"
                style={{ width: "min(100cqw, 100cqh)" }}
                onClick={(e) => e.stopPropagation()}
              >
                <ProductMedia
                  product={productOf(current.toy)}
                  sizes="(min-width: 1024px) 1000px, 100vw"
                  closeUp={current.closeUp}
                  alt={altFor(current)}
                  eager
                  className="rounded-[1.75rem] shadow-lift sm:rounded-[2.25rem]"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                step(1);
              }}
              aria-label="Next picture"
              className="absolute right-3 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-bone/10 text-bone transition-colors hover:bg-bone hover:text-ink sm:right-8"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          <div
            className="mx-auto flex w-full max-w-2xl flex-col items-center px-6 pb-8 pt-6 text-center text-bone"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="story-voice text-[clamp(1.2rem,2.4vw,1.55rem)] leading-snug">{current.caption}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <TLink
                href={`/product/${current.toy.slug}`}
                onClick={close}
                className="inline-flex h-12 items-center rounded-full px-6 font-display text-sm font-bold ring-2 ring-bone/30 transition-colors hover:bg-bone hover:text-ink"
              >
                Meet {current.toy.character.name}
              </TLink>
              <AddButton product={productOf(current.toy)} variant="pill" tone="light" className="h-12 px-6" />
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {story !== null && <StoryViewer key="story" startAt={story} onClose={() => setStory(null)} />}
      </AnimatePresence>
    </>
  );
}
