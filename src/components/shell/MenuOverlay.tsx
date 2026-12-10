"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Volume2, VolumeX } from "lucide-react";
import { gsap } from "@/lib/gsap";
import { useCatalog, useSettings } from "@/components/backend/CatalogProvider";
import { socialLinks } from "@/data/brand";
import { MENU_LINKS, QUICK_LINKS } from "@/data/nav";
import { whatsappLinkFor } from "@/data/settings";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { trapFocus } from "@/lib/focus";
import { sortProducts } from "@/lib/commerce/filters";
import { cn } from "@/lib/cn";
import { useUIStore } from "@/store/useUIStore";
import { useCartStore } from "@/store/useCartStore";
import { useHydrated } from "@/hooks/useHydrated";
import { useAccount } from "@/lib/account/useAccount";
import { ProductMedia } from "@/components/product/ProductMedia";
import { ShapeGlyph, SHAPE_CYCLE } from "@/components/ui/Shapes";
import { TLink } from "./Transition";
import { useVisibleCategories } from "@/lib/commerce/useCategories";

const FRAME_SHAPES = [
  "rounded-t-[999px]",
  "rounded-[2.5rem]",
  "rounded-full",
  "rounded-[3rem_3rem_1rem_3rem]",
  "rounded-[999px_999px_2rem_2rem]",
  "rounded-[2rem]",
];

/** Full-screen paper-layer menu: big links with a product preview that follows your hover. */
export function MenuOverlay() {
  const catalog = useCatalog();
  // the pictures that float beside the menu are the shop's best-loved toys that are in stock
  const previews = useMemo(() => sortProducts(catalog.products, "popular").filter((p) => p.stock > 0).slice(0, 6), [catalog]);
  const settings = useSettings();
  const categories = useVisibleCategories();
  const open = useUIStore((s) => s.menuOpen);
  const setMenuOpen = useUIStore((s) => s.setMenuOpen);
  const soundEnabled = useCartStore((s) => s.soundEnabled);
  const toggleSound = useCartStore((s) => s.toggleSound);
  const hydrated = useHydrated();
  const { ready: accountReady, session, live } = useAccount();
  // the shop owner's account link is the admin panel; the customer account pages are not for them
  const isAdmin = accountReady && live && session?.role === "admin";
  const soundOn = hydrated ? soundEnabled : true;
  const rootRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const [hover, setHover] = useState(0);
  const wa = whatsappLinkFor(settings);
  const socials = socialLinks(settings);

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
        .fromTo(panels, { yPercent: 100 }, { yPercent: 0, duration: 0.75, ease: "power4.inOut", stagger: 0.07 })
        .fromTo(lines, { yPercent: 118 }, { yPercent: 0, duration: 0.9, ease: "power4.out", stagger: 0.05 }, "-=0.4")
        .fromTo(extras, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.06 }, "-=0.7");
      window.setTimeout(() => {
        root.querySelector<HTMLElement>("a[href]")?.focus({ preventScroll: true });
      }, 450);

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
        .to(lines, { yPercent: -118, duration: 0.4, ease: "power3.in", stagger: 0.025 }, 0)
        .to(panels, { yPercent: -100, duration: 0.65, ease: "power4.inOut", stagger: { each: 0.06, from: "end" } }, 0.15);
      document.getElementById("menu-button")?.focus({ preventScroll: true });
    }
  }, [open, setMenuOpen]);

  return (
    <div id="site-menu" ref={rootRef} role="dialog" aria-modal="true" aria-label="Site menu" className="fixed inset-0 z-[60]" style={{ display: "none" }}>
      <div data-panel className="absolute inset-0 bg-mustard" />
      <div data-panel className="absolute inset-0 bg-clay" />
      <div data-panel className="absolute inset-0 bg-ink" />

      <div
        data-lenis-prevent
        className="relative z-10 mx-auto grid h-full max-w-[calc(var(--content-max)+var(--gutter)*2)] grid-rows-[1fr_auto] gap-6 overflow-y-auto overscroll-contain px-[var(--gutter)] pb-6 pt-[calc(var(--safe-top)+0.75rem)] lg:pt-[calc(var(--safe-top)+1rem)] text-bone lg:grid-cols-[1.25fr_1fr] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-14 lg:pb-8"
      >
        <nav aria-label="Primary" className="flex flex-col justify-center lg:min-h-0">
          <ul className="flex flex-col">
            {MENU_LINKS.map((item, i) => (
              <li key={item.href} className="overflow-hidden">
                <div data-line className="will-change-transform">
                  <TLink
                    href={item.href}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    className="group flex items-baseline gap-4 py-[0.5svh] sm:gap-6"
                    data-cursor="Go"
                  >
                    <span className="eyebrow w-7 shrink-0 text-mustard sm:w-9">{item.num}</span>
                    <span
                      className="relative font-display font-extrabold leading-[1] tracking-tight transition-[transform,color] duration-500 ease-out-expo group-hover:translate-x-3 group-hover:text-mustard group-focus-visible:text-mustard"
                      style={{ fontSize: "clamp(2.1rem, min(6.2vw, 7.3svh), 5.2rem)", fontStretch: "86%" }}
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

        <aside className="flex flex-col gap-6 lg:min-h-0 lg:justify-between">
          <div data-extra className="relative mx-auto hidden aspect-[4/5] h-[min(36svh,22rem)] max-w-full lg:block" aria-hidden="true">
            {MENU_LINKS.map((item, i) => {
              const p = previews[i % Math.max(previews.length, 1)];
              if (!p) return null;
              return (
                <div
                  key={item.href}
                  className={cn(
                    "absolute inset-0 overflow-hidden bg-bone transition-all duration-700 ease-out-expo",
                    FRAME_SHAPES[i % FRAME_SHAPES.length],
                    hover === i ? "scale-100 opacity-100" : "pointer-events-none scale-90 opacity-0"
                  )}
                  style={{ backgroundColor: p.tint }}
                >
                  <ProductMedia product={p} sizes="22rem" alt="" className="absolute inset-0 h-full w-full !aspect-auto" />
                </div>
              );
            })}
          </div>
          <p data-extra className="story-voice hidden text-[clamp(1.3rem,2.4svh+0.5rem,1.8rem)] leading-tight text-sky lg:block" aria-hidden="true">
            {MENU_LINKS[hover]?.blurb}
          </p>

          <div data-extra>
            <p className="eyebrow mb-3 text-bone/60">Shop by category</p>
            <ul className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <li key={c.id}>
                  <TLink href={`/category/${c.id}`} className="inline-flex rounded-full bg-bone/12 px-3.5 py-1.5 text-[0.82rem] font-semibold transition-colors hover:bg-bone hover:text-ink">
                    {c.name}
                  </TLink>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div data-extra className="col-span-full flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-bone/20 pt-5 lg:col-span-2 lg:row-start-2">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-display text-base font-bold">
            {QUICK_LINKS.map((l) =>
              l.href === "/account" && isAdmin ? (
                // a plain link: the admin panel is outside the shop's page-turn
                <Link key="/admin" href="/admin" className="underline-offset-4 hover:text-mustard hover:underline">
                  Admin panel
                </Link>
              ) : (
                <TLink key={l.href} href={l.href} className="underline-offset-4 hover:text-mustard hover:underline">
                  {l.label}
                </TLink>
              )
            )}
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-mustard hover:underline">
                WhatsApp
              </a>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {socials.map((s) => (
              <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-bone/12 px-3.5 py-1.5 font-semibold transition-colors hover:bg-bone hover:text-ink">
                {s.label}
              </a>
            ))}
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              className="inline-flex items-center gap-2 rounded-full bg-bone/12 px-3.5 py-1.5 font-display text-xs font-bold tracking-wider transition-colors hover:bg-bone hover:text-ink"
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-70" />}
              Sound {soundOn ? "on" : "off"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
