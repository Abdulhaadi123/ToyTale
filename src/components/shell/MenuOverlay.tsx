"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Volume2, VolumeX } from "lucide-react";
import { gsap } from "@/lib/gsap";
import { NAV_PRIMARY, NAV_SECONDARY, SOCIALS } from "@/data/brand";
import { toyById } from "@/data/toys";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { trapFocus } from "@/lib/focus";
import { cn } from "@/lib/cn";
import { useUIStore } from "@/store/useUIStore";
import { useToyBoxStore } from "@/store/useToyBoxStore";
import { useHydrated } from "@/hooks/useHydrated";
import { ShapeGlyph, SHAPE_CYCLE } from "@/components/ui/Shapes";
import { TLink } from "./Transition";

const FRAME_SHAPES = [
  "rounded-t-[999px]",
  "rounded-[2.5rem]",
  "rounded-full",
  "rounded-[3rem_3rem_1rem_3rem]",
  "rounded-[999px_999px_2rem_2rem]",
  "rounded-[2rem]",
];

/** Full-screen paper-layer menu with a toy preview that follows your hover. */
export function MenuOverlay() {
  const open = useUIStore((s) => s.menuOpen);
  const setMenuOpen = useUIStore((s) => s.setMenuOpen);
  const currency = useToyBoxStore((s) => s.currency);
  const toggleCurrency = useToyBoxStore((s) => s.toggleCurrency);
  const soundEnabled = useToyBoxStore((s) => s.soundEnabled);
  const toggleSound = useToyBoxStore((s) => s.toggleSound);
  const hydrated = useHydrated();
  const soundOn = hydrated ? soundEnabled : true;
  const rootRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const [hover, setHover] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const panels = root.querySelectorAll("[data-panel]");
    const lines = root.querySelectorAll("[data-line]");
    const extras = root.querySelectorAll("[data-extra]");
    gsap.killTweensOf([panels, lines, extras, root]);

    if (open) {
      wasOpen.current = true;
      lockScroll();
      gsap.set(root, { display: "block" });
      gsap
        .timeline()
        .fromTo(
          panels,
          { yPercent: 100 },
          { yPercent: 0, duration: 0.85, ease: "power4.inOut", stagger: 0.08 }
        )
        .fromTo(
          lines,
          { yPercent: 118 },
          { yPercent: 0, duration: 1, ease: "power4.out", stagger: 0.055 },
          "-=0.4"
        )
        .fromTo(
          extras,
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.06 },
          "-=0.75"
        );
      window.setTimeout(() => {
        root.querySelector<HTMLElement>("a[href]")?.focus({ preventScroll: true });
      }, 500);

      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setMenuOpen(false);
        if (e.key === "Tab") trapFocus(e, root);
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }

    if (wasOpen.current) {
      wasOpen.current = false;
      unlockScroll();
      gsap
        .timeline({ onComplete: () => void gsap.set(root, { display: "none" }) })
        .to(extras, { opacity: 0, duration: 0.2 })
        .to(lines, { yPercent: -118, duration: 0.45, ease: "power3.in", stagger: 0.025 }, 0)
        .to(
          panels,
          { yPercent: -100, duration: 0.75, ease: "power4.inOut", stagger: { each: 0.07, from: "end" } },
          0.15
        );
      document.getElementById("menu-button")?.focus({ preventScroll: true });
    }
  }, [open, setMenuOpen]);

  return (
    <div
      id="site-menu"
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      className="fixed inset-0 z-[60]"
      style={{ display: "none" }}
    >
      <div data-panel className="absolute inset-0 bg-mustard" />
      <div data-panel className="absolute inset-0 bg-clay" />
      <div data-panel className="absolute inset-0 bg-ink" />

      <div className="relative z-10 mx-auto grid h-full max-w-[calc(var(--content-max)+var(--gutter)*2)] grid-rows-[1fr_auto] gap-6 px-[var(--gutter)] pb-6 pt-[calc(var(--safe-top)+1rem)] text-bone lg:grid-cols-[1.35fr_1fr] lg:grid-rows-1 lg:gap-14 lg:pb-10">
        <nav aria-label="Primary" className="flex min-h-0 flex-col justify-center">
          <ul className="flex flex-col">
            {NAV_PRIMARY.map((item, i) => (
              <li key={item.href} className="overflow-hidden">
                <div data-line className="will-change-transform">
                  <TLink
                    href={item.href}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    className="group flex items-baseline gap-4 py-[0.6svh] sm:gap-6"
                    data-cursor="Go"
                  >
                    <span className="eyebrow w-7 shrink-0 text-mustard sm:w-9">{item.num}</span>
                    <span
                      className="relative font-display font-extrabold leading-[0.95] tracking-tight transition-[transform,color] duration-500 ease-out-expo group-hover:translate-x-3 group-hover:text-mustard group-focus-visible:text-mustard"
                      style={{ fontSize: "clamp(2.25rem, min(7vw, 10.5svh), 6.2rem)", fontStretch: "86%" }}
                    >
                      {item.label}
                    </span>
                    <ShapeGlyph
                      kind={SHAPE_CYCLE[i % SHAPE_CYCLE.length]}
                      className="hidden -translate-x-4 self-center text-[1.6rem] text-mustard opacity-0 transition-all duration-500 ease-out-expo group-hover:translate-x-0 group-hover:opacity-100 sm:block"
                    />
                  </TLink>
                </div>
              </li>
            ))}
          </ul>
        </nav>

        <aside className="hidden min-h-0 flex-col justify-between lg:flex" aria-hidden="true">
          <div data-extra className="relative mx-auto mt-2 aspect-[4/5] h-[min(54svh,30rem)] max-w-full">
            {NAV_PRIMARY.map((item, i) => {
              const toy = toyById(item.toyId);
              if (!toy) return null;
              return (
                <div
                  key={item.href}
                  className={cn(
                    "absolute inset-0 overflow-hidden bg-bone transition-all duration-700 ease-out-expo",
                    FRAME_SHAPES[i % FRAME_SHAPES.length],
                    hover === i
                      ? "scale-100 opacity-100"
                      : "pointer-events-none scale-90 opacity-0"
                  )}
                  style={{ backgroundColor: toy.tintHex }}
                >
                  <Image
                    src={toy.image}
                    alt=""
                    fill
                    sizes="26rem"
                    className="object-cover mix-blend-multiply"
                  />
                </div>
              );
            })}
          </div>
          <p data-extra className="story-voice mt-6 text-[clamp(1.4rem,2.6svh+0.6rem,2rem)] leading-tight text-sky">
            {NAV_PRIMARY[hover]?.blurb}
          </p>
        </aside>

        <div
          data-extra
          className="col-span-full flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-bone/20 pt-5 lg:col-span-2 lg:row-start-2"
        >
          <div className="flex items-center gap-6 font-display text-lg font-bold">
            {NAV_SECONDARY.map((l) => (
              <TLink key={l.href} href={l.href} className="underline-offset-4 hover:text-mustard hover:underline">
                {l.label}
              </TLink>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {SOCIALS.map((s) =>
              s.url ? (
                <a
                  key={s.id}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-bone/12 px-3.5 py-1.5 font-semibold transition-colors hover:bg-bone hover:text-ink"
                >
                  {s.label}
                </a>
              ) : (
                <span
                  key={s.id}
                  aria-disabled="true"
                  title="Coming soon"
                  className="rounded-full bg-bone/8 px-3.5 py-1.5 font-semibold text-bone/50"
                >
                  {s.label} · soon
                </span>
              )
            )}
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              className="ml-1 inline-flex items-center gap-2 rounded-full bg-bone/12 px-3.5 py-1.5 font-display text-xs font-bold tracking-wider transition-colors hover:bg-bone hover:text-ink"
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-70" />}
              Sound {soundOn ? "on" : "off"}
            </button>
            <button
              type="button"
              onClick={toggleCurrency}
              aria-label={`Prices shown in ${currency}. Switch currency`}
              className="rounded-full bg-bone/12 px-3.5 py-1.5 font-display text-xs font-bold tracking-wider transition-colors hover:bg-bone hover:text-ink"
            >
              {currency}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
