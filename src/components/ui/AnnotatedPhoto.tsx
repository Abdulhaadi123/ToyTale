"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import type { ToyProduct } from "@/data/toys";
import { mapPoint } from "@/lib/product";
import { productOf } from "@/data/catalog";
import { ProductMedia } from "@/components/product/ProductMedia";

const clampPct = (v: number) => Math.min(93, Math.max(7, v));

/**
 * A close look at the photograph. Every note describes something you can see in
 * the picture — nothing here is a claim about certification or testing.
 */
export function AnnotatedPhoto({
  toy,
  className,
  sizes = "(min-width: 1024px) 36rem, 92vw",
}: {
  toy: ToyProduct;
  className?: string;
  sizes?: string;
}) {
  const [open, setOpen] = useState(0);
  const spot = toy.hotspots[open] ?? toy.hotspots[0];

  return (
    <div className={cn("grid gap-8", className)}>
      <div className="relative">
        <ProductMedia
          product={productOf(toy)}
          sizes={sizes}
          className="rounded-[2.4rem] shadow-paper ring-1 ring-ink/5"
        />
        {toy.hotspots.map((h, i) => {
          const pt = mapPoint(toy.focus, h.x, h.y);
          return (
            <button
              key={h.label}
              type="button"
              onClick={() => setOpen(i)}
              onMouseEnter={() => setOpen(i)}
              onFocus={() => setOpen(i)}
              aria-label={`${h.label}: ${h.note}`}
              aria-pressed={open === i}
              className="group absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center"
              style={{ left: `${clampPct(pt.x)}%`, top: `${clampPct(pt.y)}%` }}
            >
              <span
                className={cn(
                  "relative grid h-9 w-9 place-items-center rounded-full font-display text-sm font-extrabold transition-all duration-500 ease-spring",
                  open === i ? "scale-110 bg-ink text-bone" : "bg-bone text-ink shadow-paper group-hover:scale-110"
                )}
              >
                {open === i && (
                  <span className="absolute inset-0 animate-ping rounded-full bg-ink/40" aria-hidden="true" />
                )}
                <span className="relative">{i + 1}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="min-h-[7.5rem]" aria-live="polite">
        <p className="eyebrow text-ink-soft">
          Look closer · {open + 1} of {toy.hotspots.length}
        </p>
        <div key={spot.label} className="fade-up">
          <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight">{spot.label}</h3>
          <p className="mt-3 max-w-[44ch] leading-relaxed text-ink-soft">{spot.note}</p>
        </div>
      </div>
    </div>
  );
}
