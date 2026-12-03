"use client";

import { useEffect, useRef } from "react";
import { NAV_PRIMARY, NAV_SECONDARY, SOCIALS } from "@/data/brand";
import { useFinePointer, useReducedMotion } from "@/hooks/useMediaQuery";
import { LogoMark, Wordmark } from "@/components/ui/Logo";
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
      className="select-none overflow-x-clip whitespace-nowrap pb-[0.2em] pt-[0.12em] text-center font-display font-extrabold leading-[0.95] text-bone"
      style={{ fontSize: "clamp(4.5rem, 18vw, 18rem)", letterSpacing: "-0.04em" }}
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

const byHref = Object.fromEntries([...NAV_PRIMARY, ...NAV_SECONDARY].map((l) => [l.href, l.label]));

const GROUPS = [
  { title: "Explore", hrefs: ["/toys", "/characters", "/world", "/gallery"] },
  { title: "About", hrefs: ["/our-story", "/stories"] },
  { title: "Help", hrefs: ["/faq", "/contact"] },
] as const;

/** A quiet, structured footer: who we are, where things are, and one big sign-off. */
export function SiteFooter() {
  // Only real profiles are shown. Until URLs are set in src/data/brand.ts there is nothing to list.
  const socials = SOCIALS.filter((s) => s.url);

  return (
    <footer className="relative overflow-x-clip bg-ink-deep pb-28 text-bone">
      <div className="page-container">
        <div className="grid gap-14 border-t border-bone/12 pt-14 lg:grid-cols-[1.1fr_1.5fr] lg:gap-24 lg:pt-20">
          <div>
            <TLink
              href="/"
              className="inline-flex items-center gap-3 rounded-full"
              aria-label="ToyTale — home"
              data-cursor="Home"
            >
              <LogoMark className="h-10" />
              <Wordmark className="text-bone" style={{ fontSize: "2rem" }} />
            </TLink>
            <p className="body mt-6 max-w-[25rem] text-pretty text-bone/70">
              Wooden, tactile, screen-free playthings for ages 0 to 14. Every toy is a first line. The child writes the rest.
            </p>
            {socials.length > 0 && (
              <ul className="mt-7 flex flex-wrap gap-2.5" aria-label="Follow ToyTale">
                {socials.map((s) => (
                  <li key={s.id}>
                    <a
                      href={s.url ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex rounded-full bg-bone/10 px-4 py-2 font-display text-sm font-bold transition-colors hover:bg-bone hover:text-ink"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-12 sm:grid-cols-3">
            {GROUPS.map((g) => (
              <nav key={g.title} aria-label={g.title}>
                <h3 className="eyebrow text-mustard">{g.title}</h3>
                <ul className="mt-6 space-y-3.5">
                  {g.hrefs.map((href) => (
                    <li key={href}>
                      <TLink
                        href={href}
                        className="font-display text-[1.05rem] font-semibold text-bone/85 underline-offset-4 transition-colors hover:text-mustard hover:underline"
                      >
                        {byHref[href]}
                      </TLink>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-16 lg:mt-20">
        <FooterWordmark />
      </div>

      <div className="page-container mt-4">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-bone/12 pt-6 text-sm text-bone/55">
          <p>
            © <span suppressHydrationWarning>{new Date().getFullYear()}</span> ToyTale. Prices in PKR and USD.
          </p>
          <p>Demo storefront — checkout and delivery aren&rsquo;t live yet.</p>
        </div>
      </div>
    </footer>
  );
}
