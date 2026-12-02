"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import { formatToyPrice } from "@/lib/currency";
import { SHAPE_ASPECT, SHAPE_CLASS } from "@/lib/shapes";
import { cn } from "@/lib/cn";
import type { ToyProduct } from "@/data/toys";
import { useFinePointer, useReducedMotion } from "@/hooks/useMediaQuery";
import { useCurrency } from "@/store/useToyBoxStore";
import { AddButton } from "@/components/cart/AddButton";
import { DraggableToy } from "@/components/cart/DraggableToy";
import { TLink } from "@/components/shell/Transition";

interface ToyCardProps {
  toy: ToyProduct;
  className?: string;
  dimmed?: boolean;
  priority?: boolean;
  sizes?: string;
}

/**
 * A toy in its own shaped frame. Pick it up and drop it in the Toy Box, tap + to
 * fly it in, or click through to the toy's page. The frame tilts toward the pointer.
 */
export function ToyCard({
  toy,
  className,
  dimmed = false,
  priority = false,
  sizes = "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw",
}: ToyCardProps) {
  const currency = useCurrency();
  const frameRef = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  const reduce = useReducedMotion();
  const tilt = fine && !reduce;

  const onMove = (e: React.PointerEvent) => {
    if (!tilt || !frameRef.current) return;
    const r = frameRef.current.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(frameRef.current, {
      rotateY: nx * 12,
      rotateX: -ny * 10,
      transformPerspective: 900,
      duration: 0.5,
      ease: "power3.out",
      overwrite: "auto",
    });
  };
  const onLeave = () => {
    if (!tilt || !frameRef.current) return;
    gsap.to(frameRef.current, { rotateY: 0, rotateX: 0, duration: 0.9, ease: "elastic.out(1, 0.5)" });
  };

  return (
    <article
      className={cn(
        "group relative transition-[opacity,transform,filter] duration-700 ease-out-expo",
        dimmed && "scale-[0.94] opacity-30 saturate-50",
        className
      )}
      aria-label={toy.name}
    >
      <DraggableToy toy={toy} label="Drag" className="relative">
        <TLink
          href={`/toys/${toy.slug}`}
          draggable={false}
          aria-label={`${toy.name}: see the toy`}
          className="block"
          onPointerMove={onMove}
          onPointerLeave={onLeave}
        >
          <div
            ref={frameRef}
            className={cn("relative w-full overflow-hidden will-change-transform", SHAPE_CLASS[toy.shape], SHAPE_ASPECT[toy.shape])}
            style={{ backgroundColor: toy.tintHex }}
          >
            <Image
              src={toy.image}
              alt={`${toy.name}, a wooden toy for ages ${toy.ageLabel}`}
              fill
              sizes={sizes}
              priority={priority}
              draggable={false}
              className="object-cover mix-blend-multiply transition-transform duration-[900ms] ease-out-expo group-hover:scale-[1.07]"
            />
            <span className="absolute bottom-4 left-4 grid h-10 w-10 place-items-center rounded-full bg-bone/90 font-display text-sm font-extrabold shadow-paper">
              {toy.no}
            </span>
          </div>
        </TLink>
      </DraggableToy>

      <div className="mt-4 flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <TLink
            href={`/toys/${toy.slug}`}
            className="block font-display text-[1.3rem] font-extrabold leading-tight underline-offset-4 hover:underline"
          >
            {toy.name}
          </TLink>
          <p className="story-voice mt-0.5 text-[1.3rem] leading-tight text-ink-soft">
            {toy.character.name}: {toy.tagline}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-bold text-bone"
              style={{ backgroundColor: toy.accentHex }}
            >
              Ages {toy.ageLabel}
            </span>
            <span className="font-display font-bold">{formatToyPrice(toy, currency)}</span>
          </p>
        </div>
        <AddButton toy={toy} />
      </div>
    </article>
  );
}
