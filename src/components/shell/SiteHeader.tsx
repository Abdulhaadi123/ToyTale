"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { pageNameFor } from "@/data/brand";
import { cn } from "@/lib/cn";
import { useBoxSummary, useCurrency, useToyBoxStore } from "@/store/useToyBoxStore";
import { useUIStore } from "@/store/useUIStore";
import { LogoMark, Wordmark } from "@/components/ui/Logo";
import { ChestIcon } from "@/components/cart/ChestIcon";
import { TLink } from "./Transition";

function ChapterIndicator() {
  const chapter = useUIStore((s) => s.chapter);
  const pathname = usePathname();
  const onHome = pathname === "/";
  const label = onHome && chapter ? chapter.label : pageNameFor(pathname);
  const num =
    onHome && chapter
      ? `${String(chapter.index).padStart(2, "0")} / ${String(chapter.total).padStart(2, "0")}`
      : null;

  return (
    <div
      className="hidden min-w-0 items-center gap-3 lg:flex"
      aria-live="polite"
      aria-atomic="true"
    >
      <span key={label} className="fade-up flex items-center gap-3">
        {num && (
          <span className="eyebrow whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-bone">
            Ch. {num}
          </span>
        )}
        <span className="story-voice truncate py-0.5 text-[1.35rem] leading-[1.45] text-ink">
          {label}
        </span>
      </span>
    </div>
  );
}

function CurrencyToggle() {
  const currency = useCurrency();
  const toggle = useToyBoxStore((s) => s.toggleCurrency);
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Prices shown in ${currency}. Switch currency`}
      className="relative hidden h-10 items-center rounded-full bg-ink/8 p-1 font-display text-[0.72rem] font-bold tracking-wider sm:flex"
    >
      {(["PKR", "USD"] as const).map((c) => (
        <span
          key={c}
          className={cn(
            "relative z-10 grid h-8 w-11 place-items-center rounded-full transition-colors duration-300",
            currency === c ? "bg-ink text-bone" : "text-ink/60"
          )}
        >
          {c}
        </span>
      ))}
    </button>
  );
}

function BoxButton() {
  const { count } = useBoxSummary();
  const setDrawerOpen = useToyBoxStore((s) => s.setDrawerOpen);
  return (
    <button
      type="button"
      onClick={() => setDrawerOpen(true)}
      aria-label={`Open Toy Box, ${count} ${count === 1 ? "toy" : "toys"} inside`}
      className="group relative flex h-10 items-center gap-2 rounded-full bg-mustard pl-2.5 pr-3.5 font-display text-sm font-bold text-ink transition-transform duration-300 ease-spring hover:scale-105"
    >
      <ChestIcon className="h-6 w-7" />
      <span className="hidden whitespace-nowrap sm:inline">Toy Box</span>
      <span
        className={cn(
          "grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs transition-colors",
          count > 0 ? "bg-clay text-bone" : "bg-ink/12 text-ink/70"
        )}
      >
        {count}
      </span>
    </button>
  );
}

export function SiteHeader() {
  const headerRef = useRef<HTMLElement>(null);
  const menuOpen = useUIStore((s) => s.menuOpen);
  const setMenuOpen = useUIStore((s) => s.setMenuOpen);

  // Slide away while reading downward, come back on any upward scroll.
  useEffect(() => {
    let last = window.scrollY;
    let hidden = false;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - last;
      if (Math.abs(dy) < 6) return;
      const shouldHide = dy > 0 && y > 260 && !useUIStore.getState().menuOpen;
      if (shouldHide !== hidden) {
        hidden = shouldHide;
        headerRef.current?.setAttribute("data-hidden", String(shouldHide));
        // sticky UI elsewhere (toolbars, galleries) follows the header up and down
        document.documentElement.setAttribute("data-chrome", shouldHide ? "hidden" : "shown");
      }
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeAttribute("data-chrome");
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className="fixed inset-x-0 top-0 z-[65] px-3 pt-3 transition-transform duration-500 ease-out-expo data-[hidden=true]:-translate-y-[140%] sm:px-5 sm:pt-4"
    >
      <div className={cn(
          "mx-auto flex max-w-[calc(var(--content-max)+var(--gutter)*2)] items-center justify-between gap-3 rounded-full py-2 pl-5 pr-2 shadow-paper ring-1 ring-ink/10 backdrop-blur-md transition-colors duration-500",
          menuOpen ? "bg-bone" : "bg-bone/90"
        )}>
        <TLink
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-full"
          aria-label="ToyTale — home"
          data-cursor="Home"
        >
          <LogoMark className="h-8" />
          <Wordmark />
        </TLink>

        <ChapterIndicator />

        <div className="flex items-center gap-1.5 sm:gap-2">
          <CurrencyToggle />
          <BoxButton />
          <button
            id="menu-button"
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            className="flex h-10 items-center gap-2.5 rounded-full bg-ink pl-4 pr-3.5 font-display text-sm font-bold text-bone transition-transform duration-300 ease-spring hover:scale-105"
          >
            <span>{menuOpen ? "Close" : "Menu"}</span>
            <span className="relative block h-3 w-5" aria-hidden="true">
              <span
                className={cn(
                  "absolute left-0 h-[2.5px] w-full rounded-full bg-current transition-all duration-500 ease-out-expo",
                  menuOpen ? "top-[5px] rotate-45" : "top-0"
                )}
              />
              <span
                className={cn(
                  "absolute left-0 h-[2.5px] w-full rounded-full bg-current transition-all duration-500 ease-out-expo",
                  menuOpen ? "top-[5px] -rotate-45" : "top-[9px]"
                )}
              />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
