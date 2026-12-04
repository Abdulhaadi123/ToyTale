"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { SHAPE_CLASS } from "@/lib/shapes";
import { cn } from "@/lib/cn";
import { TOY_CATALOG } from "@/data/toys";
import { TLink } from "@/components/shell/Transition";

/** The cast list: hover a name and its photo steps forward. */
export function CastIndex() {
  const [active, setActive] = useState(0);
  const toy = TOY_CATALOG[active];

  return (
    <div className="grid gap-12 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
      <ol className="divide-y divide-ink/12 border-y border-ink/12">
        {TOY_CATALOG.map((t, i) => (
          <li key={t.id} onMouseEnter={() => setActive(i)}>
            <TLink
              href={`/product/${t.slug}`}
              onFocus={() => setActive(i)}
              className="group grid grid-cols-[2.6rem_1fr_auto] items-center gap-x-3 py-5 sm:grid-cols-[4rem_1fr_auto] sm:gap-x-5"
              data-cursor="Meet"
            >
              <span className="eyebrow text-ink-soft">{t.no}</span>
              <span className="min-w-0">
                <span
                  className="block font-display font-extrabold leading-[0.9] tracking-tight transition-[transform,color] duration-500 ease-out-expo group-hover:translate-x-3"
                  style={{ fontSize: "clamp(3rem, 7.4vw, 6.6rem)", fontStretch: "82%", color: active === i ? t.accentHex : undefined }}
                >
                  {t.character.name}
                </span>
                <span className="story-voice mt-1 block text-[clamp(1.2rem,1.8vw,1.55rem)] leading-tight text-ink-soft">
                  {t.character.role} · “{t.character.catchphrase}”
                </span>
              </span>
              <span className="flex items-center gap-3">
                <span
                  className={cn("relative h-14 w-14 shrink-0 overflow-hidden lg:hidden", SHAPE_CLASS[t.shape])}
                  style={{ backgroundColor: t.tintHex }}
                >
                  <Image src={t.image} alt="" fill sizes="56px" className="object-cover mix-blend-multiply" />
                </span>
                <ArrowUpRight className="hidden h-7 w-7 text-ink/40 transition-all duration-500 ease-spring group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-ink sm:block" />
              </span>
            </TLink>
          </li>
        ))}
      </ol>

      <div className="relative hidden lg:block">
        <div className="sticky top-32">
          <div className="relative aspect-[4/5] w-full" aria-hidden="true">
            {TOY_CATALOG.map((t, i) => (
              <div
                key={t.id}
                className={cn(
                  "absolute inset-0 overflow-hidden transition-all duration-700 ease-out-expo",
                  SHAPE_CLASS[t.shape === "ticket" ? "squircle" : t.shape],
                  active === i ? "scale-100 opacity-100" : "scale-90 opacity-0"
                )}
                style={{ backgroundColor: t.tintHex }}
              >
                <Image src={t.image} alt="" fill sizes="30vw" className="object-cover mix-blend-multiply" />
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-xl font-extrabold">{toy.name}</p>
              <p className="story-voice text-xl text-ink-soft">{toy.tagline}</p>
            </div>
            <span className="rounded-full px-3 py-1 text-xs font-bold text-bone" style={{ backgroundColor: `color-mix(in srgb, ${toy.accentHex} 84%, #1b2742)` }}>
              Ages {toy.ageLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
