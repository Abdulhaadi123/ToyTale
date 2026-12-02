"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, PlayCircle, X } from "lucide-react";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { cn } from "@/lib/cn";
import { AGE_CHAPTERS, TOY_CATALOG, type AgeGroupId, type ToyProduct } from "@/data/toys";
import { Button } from "@/components/ui/Button";
import { TLink } from "@/components/shell/Transition";
import { StoryViewer } from "./StoryViewer";

interface Tile {
  id: string;
  toy: ToyProduct;
  kind: "full" | "detail";
  x: number;
  y: number;
  caption: string;
  aspect: string;
}

const ASPECTS = ["aspect-square", "aspect-[4/5]", "aspect-[5/4]", "aspect-[3/4]", "aspect-square", "aspect-[4/3]"];

function buildTiles(): Tile[] {
  const tiles: Tile[] = [];
  TOY_CATALOG.forEach((toy, ti) => {
    tiles.push({
      id: `${toy.id}-full`,
      toy,
      kind: "full",
      x: 50,
      y: 50,
      caption: `${toy.character.name} — ${toy.name}`,
      aspect: ASPECTS[(ti * 2) % ASPECTS.length],
    });
    toy.hotspots.slice(0, 2).forEach((h, hi) => {
      tiles.push({
        id: `${toy.id}-d${hi}`,
        toy,
        kind: "detail",
        x: h.x,
        y: h.y,
        caption: `${h.label}. ${h.note}`,
        aspect: ASPECTS[(ti * 2 + hi + 1 + 3) % ASPECTS.length],
      });
    });
  });
  return tiles;
}

function TileImage({ tile, sizes, className }: { tile: Tile; sizes: string; className?: string }) {
  return (
    <Image
      src={tile.toy.image}
      alt={tile.kind === "full" ? `${tile.toy.name}, photographed` : `Close-up of ${tile.toy.name}: ${tile.caption.split(".")[0]}`}
      fill
      sizes={sizes}
      draggable={false}
      className={cn("object-cover mix-blend-multiply", className)}
      style={tile.kind === "detail" ? { transform: "scale(2.4)", transformOrigin: `${tile.x}% ${tile.y}%` } : undefined}
    />
  );
}

/** The Picture Book: filterable masonry, a keyboard-friendly lightbox, and story mode. */
export function GalleryClient() {
  const tiles = useMemo(() => buildTiles(), []);
  const [filter, setFilter] = useState<"all" | AgeGroupId>("all");
  const [open, setOpen] = useState<number | null>(null);
  const [story, setStory] = useState(false);

  const shown = useMemo(
    () => tiles.filter((t) => filter === "all" || t.toy.ageGroup === filter),
    [tiles, filter]
  );

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (d: number) => setOpen((i) => (i === null ? i : (i + d + shown.length) % shown.length)),
    [shown.length]
  );

  useEffect(() => {
    if (open === null) return;
    lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [open, close, step]);

  const current = open !== null ? shown[open] : null;

  return (
    <>
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter pictures by chapter">
            {[{ id: "all" as const, label: "Everything" }, ...AGE_CHAPTERS.map((c) => ({ id: c.id, label: c.collection }))].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={cn(
                  "h-11 rounded-full px-5 font-display font-bold transition-all duration-300 ease-spring",
                  filter === f.id ? "bg-ink text-bone shadow-[0_5px_0_0_var(--color-ink-deep)]" : "bg-bone ring-1 ring-ink/12 hover:-translate-y-0.5"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <Button variant="clay" icon={<PlayCircle className="h-5 w-5" />} onClick={() => setStory(true)} data-cursor="Play">
            Play the story
          </Button>
        </div>

        <ul className="mt-12 columns-1 gap-5 sm:columns-2 lg:columns-3" aria-label="Pictures">
          {shown.map((t, i) => (
            <li key={t.id} className="mb-5 break-inside-avoid" data-reveal>
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`Open picture: ${t.caption}`}
                data-cursor="Open"
                className="group relative block w-full overflow-hidden rounded-[1.8rem] text-left shadow-paper transition-transform duration-500 ease-out-expo hover:-translate-y-1"
              >
                <span className={cn("relative block w-full", t.aspect)} style={{ backgroundColor: t.toy.tintHex }}>
                  <TileImage tile={t} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw" className="transition-transform duration-[900ms] ease-out-expo group-hover:scale-105" />
                </span>
                <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-ink-deep/70 to-transparent p-4 pt-10 text-bone opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                  <span className="font-display text-sm font-bold">{t.kind === "full" ? t.toy.character.name : `${t.toy.character.name}, up close`}</span>
                  <span className="eyebrow text-[0.62rem]">{t.kind === "full" ? "Photo" : "Detail"}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {current && (
        <div
          className="fixed inset-0 z-[90] flex flex-col bg-ink-deep/95 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Picture viewer"
          onClick={close}
        >
          <div className="flex items-center justify-between px-5 py-4 text-bone" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">
              {open! + 1} / {shown.length}
            </p>
            <button type="button" onClick={close} aria-label="Close viewer" className="grid h-11 w-11 place-items-center rounded-full bg-bone/10 hover:bg-bone hover:text-ink">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => step(-1)} aria-label="Previous picture" className="absolute left-2 z-10 grid h-12 w-12 place-items-center rounded-full bg-bone/10 text-bone hover:bg-bone hover:text-ink sm:left-6">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <div key={current.id} className="fade-up relative aspect-square h-full max-h-[78svh] w-auto max-w-full overflow-hidden rounded-[2rem]" style={{ backgroundColor: current.toy.tintHex }}>
              <TileImage tile={current} sizes="90vw" />
            </div>
            <button type="button" onClick={() => step(1)} aria-label="Next picture" className="absolute right-2 z-10 grid h-12 w-12 place-items-center rounded-full bg-bone/10 text-bone hover:bg-bone hover:text-ink sm:right-6">
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
          <div className="mx-auto w-full max-w-2xl px-6 pb-8 pt-5 text-center text-bone" onClick={(e) => e.stopPropagation()}>
            <p className="story-voice text-[1.5rem] leading-snug">{current.caption}</p>
            <TLink href={`/toys/${current.toy.slug}`} onClick={close} className="mt-3 inline-block font-display font-bold text-mustard underline underline-offset-4">
              Meet {current.toy.character.name}
            </TLink>
          </div>
        </div>
      )}

      {story && <StoryViewer onClose={() => setStory(false)} />}
    </>
  );
}
