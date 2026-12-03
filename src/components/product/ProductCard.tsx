"use client";

import { useRef } from "react";
import { Expand } from "lucide-react";
import { chapterById, type ToyProduct } from "@/data/toys";
import { cn } from "@/lib/cn";
import { formatToyPrice } from "@/lib/currency";
import { useCurrency } from "@/store/useToyBoxStore";
import { AddButton } from "@/components/cart/AddButton";
import { DraggableToy } from "@/components/cart/DraggableToy";
import { TLink } from "@/components/shell/Transition";
import { ProductMedia } from "./ProductMedia";
import { useQuickLook } from "./QuickLook";

interface ProductCardProps {
  toy: ToyProduct;
  /** the toys Quick Look should step through (defaults to the whole shelf) */
  list?: string[];
  eager?: boolean;
  className?: string;
  sizes?: string;
}

/**
 * The shop's product card. A calm square stage, then name, a line of story, price and
 * an add button, with plenty of air between them. Pick the photo up and drop it in the
 * Toy Box, tap + to fly it in, or open a Quick Look without leaving the page.
 */
export function ProductCard({
  toy,
  list,
  eager = false,
  className,
  sizes = "(min-width: 1024px) 380px, (min-width: 640px) 45vw, 92vw",
}: ProductCardProps) {
  const currency = useCurrency();
  const { open } = useQuickLook();
  const mediaRef = useRef<HTMLDivElement>(null);
  const chapter = chapterById(toy.ageGroup);

  return (
    <article className={cn("group/card flex h-full flex-col", className)} aria-label={toy.name}>
      <div ref={mediaRef} className="group/media relative">
        <DraggableToy toy={toy} label="Drag" className="rounded-[2rem]">
          <TLink
            href={`/toys/${toy.slug}`}
            draggable={false}
            aria-label={`${toy.name}: see the toy`}
            className="block overflow-hidden rounded-[2rem] shadow-paper ring-1 ring-ink/5 transition-shadow duration-500 group-hover/card:shadow-lift"
          >
            <ProductMedia toy={toy} sizes={sizes} eager={eager} hoverZoom />
          </TLink>
        </DraggableToy>

        <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-bone/90 px-3.5 py-1.5 font-display text-xs font-extrabold tracking-wide shadow-paper backdrop-blur-sm">
          No. {toy.no}
        </span>

        <button
          type="button"
          onClick={() => open(toy.id, list)}
          aria-label={`Quick look: ${toy.name}`}
          className={cn(
            "absolute bottom-4 right-4 inline-flex h-11 items-center gap-2 rounded-full bg-bone/95 px-4 font-display text-sm font-bold text-ink shadow-paper backdrop-blur-sm transition-all duration-300 hover:bg-ink hover:text-bone",
            // touch screens can't hover, so the button is simply there; with a mouse it appears on hover or focus
            "[@media(hover:hover)]:translate-y-2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:translate-y-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:focus-visible:translate-y-0 [@media(hover:hover)]:focus-visible:opacity-100"
          )}
        >
          <Expand className="h-4 w-4" />
          <span className="[@media(hover:none)]:sr-only">Quick look</span>
        </button>
      </div>

      <div className="mt-7 flex flex-1 flex-col">
        <p className="flex items-center gap-2.5 eyebrow text-ink-soft">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: toy.accentHex }} />
          {chapter.collection}
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          Ages {toy.ageLabel}
        </p>
        <h3 className="display-sm mt-3.5">
          <TLink href={`/toys/${toy.slug}`} className="underline-offset-4 hover:underline">
            {toy.name}
          </TLink>
        </h3>
        <p className="story-voice mt-2.5 text-[1.12rem] leading-snug text-ink-soft">
          {toy.character.name}: {toy.tagline}
        </p>

        <div className="mt-auto flex items-center justify-between gap-4 pt-7">
          <p className="font-display text-[1.3rem] font-extrabold tracking-tight">
            {formatToyPrice(toy, currency)}
          </p>
          <AddButton toy={toy} variant="pill" label="Add" from={() => mediaRef.current} />
        </div>
      </div>
    </article>
  );
}
