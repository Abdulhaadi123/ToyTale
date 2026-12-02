"use client";

import { useEffect, useRef } from "react";
import { MARQUEE_WORDS, NAV_PRIMARY, NAV_SECONDARY, SOCIALS } from "@/data/brand";
import { useFinePointer, useReducedMotion } from "@/hooks/useMediaQuery";
import { useToyBoxStore } from "@/store/useToyBoxStore";
import { Marquee } from "@/components/ui/Marquee";
import { Button } from "@/components/ui/Button";
import { ShapeGlyph } from "@/components/ui/Shapes";
import { TLink } from "./Transition";

/** Big wordmark whose letters swell toward the pointer (variable font axes). */
function FooterWordmark() {
  const ref = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  const reduce = useReducedMotion();

  useEffect(() => {
    const root = ref.current;
    if (!root || !fine || reduce) return;
    const letters = Array.from(root.querySelectorAll<HTMLElement>("[data-l]"));
    let raf = 0;
    let px = -9999;
    let py = -9999;

    const apply = () => {
      raf = 0;
      for (const l of letters) {
        const r = l.getBoundingClientRect();
        const dx = px - (r.left + r.width / 2);
        const dy = py - (r.top + r.height / 2);
        const t = Math.max(0, 1 - Math.hypot(dx, dy) / 340);
        l.style.fontVariationSettings = `"wght" ${Math.round(420 + 380 * t)}, "wdth" ${Math.round(76 + 24 * t)}`;
        l.style.transform = `translateY(${(-18 * t).toFixed(1)}px) rotate(${((dx / 90) * t * -1).toFixed(2)}deg)`;
      }
    };
    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      px = py = -9999;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [fine, reduce]);

  const word = "ToyTale";
  return (
    <div
      ref={ref}
      className="select-none overflow-hidden whitespace-nowrap pb-2 text-center font-display font-extrabold leading-[0.8] text-bone"
      style={{ fontSize: "clamp(5rem, 24.5vw, 26rem)", letterSpacing: "-0.04em" }}
      aria-hidden="true"
    >
      {word.split("").map((ch, i) => (
        <span
          key={i}
          data-l
          className={`inline-block transition-[font-variation-settings,transform] duration-300 ease-out ${
            i === 3 ? "text-mustard" : ""
          }`}
          style={{ fontVariationSettings: '"wght" 420, "wdth" 76' }}
        >
          {ch}
        </span>
      ))}
    </div>
  );
}

export function SiteFooter() {
  const setDrawerOpen = useToyBoxStore((s) => s.setDrawerOpen);

  return (
    <footer className="relative overflow-hidden bg-ink-deep pb-28 text-bone">
      <div className="border-y border-bone/10 py-5">
        <Marquee
          items={MARQUEE_WORDS}
          duration={50}
          className="font-display text-[clamp(1.6rem,3.2vw,2.8rem)] font-extrabold"
          itemClassName="text-bone/90"
          shapeClasses={["text-clay", "text-mustard", "text-sage", "text-sky"]}
        />
      </div>

      <div className="mx-auto grid max-w-[1500px] gap-14 px-5 pb-10 pt-16 sm:px-10 lg:grid-cols-[1.25fr_1fr] lg:pt-24">
        <div>
          <p className="eyebrow text-mustard">Last page, first line</p>
          <h2 className="display-lg mt-5 max-w-[14ch]" data-reveal="lines">
            Pick one up. Start the story.
          </h2>
          <p className="story-voice mt-6 max-w-md text-[1.7rem] leading-snug text-sky" data-reveal>
            A toy is only an opening line. The rest is up to whoever&rsquo;s on the floor.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Button href="/toys" variant="mustard" size="lg" data-cursor="Go">
              Explore the shelf
            </Button>
            <Button
              variant="ghost-light"
              size="lg"
              onClick={() => setDrawerOpen(true)}
            >
              Open my Toy Box
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:pt-3">
          <nav aria-label="Explore">
            <h3 className="eyebrow text-bone/50">Explore</h3>
            <ul className="mt-5 space-y-3 font-display text-lg font-bold">
              {NAV_PRIMARY.slice(0, 3).map((l) => (
                <li key={l.href}>
                  <TLink href={l.href} className="underline-offset-4 transition-colors hover:text-mustard hover:underline">
                    {l.label}
                  </TLink>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Read">
            <h3 className="eyebrow text-bone/50">Read</h3>
            <ul className="mt-5 space-y-3 font-display text-lg font-bold">
              {NAV_PRIMARY.slice(3).map((l) => (
                <li key={l.href}>
                  <TLink href={l.href} className="underline-offset-4 transition-colors hover:text-mustard hover:underline">
                    {l.label}
                  </TLink>
                </li>
              ))}
              {NAV_SECONDARY.map((l) => (
                <li key={l.href}>
                  <TLink href={l.href} className="underline-offset-4 transition-colors hover:text-mustard hover:underline">
                    {l.label}
                  </TLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="col-span-2 sm:col-span-1">
            <h3 className="eyebrow text-bone/50">Follow the story</h3>
            <ul className="mt-5 flex flex-wrap gap-2 sm:block sm:space-y-3">
              {SOCIALS.map((s) => (
                <li key={s.id}>
                  {s.url ? (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 font-display text-lg font-bold underline-offset-4 transition-colors hover:text-mustard hover:underline"
                    >
                      <ShapeGlyph kind="circle" className="text-xs text-clay" />
                      {s.label}
                    </a>
                  ) : (
                    <span
                      aria-disabled="true"
                      title="Coming soon"
                      className="inline-flex items-center gap-2 font-display text-lg font-bold text-bone/40"
                    >
                      <ShapeGlyph kind="circle" className="text-xs text-bone/25" />
                      {s.label}
                      <span className="rounded-full border border-bone/20 px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-wider">
                        soon
                      </span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <FooterWordmark />

      <div className="mx-auto mt-6 flex max-w-[1500px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 text-sm text-bone/55 sm:px-10">
        <p>
          © <span suppressHydrationWarning>{new Date().getFullYear()}</span> ToyTale. Prices in PKR and USD.
        </p>
        <p>Demo storefront — checkout and delivery aren&rsquo;t live yet.</p>
      </div>
    </footer>
  );
}
