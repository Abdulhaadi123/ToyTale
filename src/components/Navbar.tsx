"use client";

import React from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useToyBoxStore } from "@/store/useToyBoxStore";
import { useHydrated } from "@/hooks/useHydrated";
import type { AgeGroupId } from "@/data/toys";

const CHAPTER_LINKS: { id: AgeGroupId; num: string; label: string }[] = [
  { id: "0-3", num: "01", label: "Sensory" },
  { id: "3-8", num: "02", label: "Imagine" },
  { id: "8+", num: "03", label: "Invent" },
];

export function Navbar() {
  const hydrated = useHydrated();
  const items = useToyBoxStore((s) => s.items);
  const currency = useToyBoxStore((s) => s.currency);
  const toggleCurrency = useToyBoxStore((s) => s.toggleCurrency);
  const soundEnabled = useToyBoxStore((s) => s.soundEnabled);
  const toggleSound = useToyBoxStore((s) => s.toggleSound);
  const setDrawerOpen = useToyBoxStore((s) => s.setDrawerOpen);

  const totalCount = hydrated
    ? items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;
  const activeCurrency = hydrated ? currency : "PKR";
  const isSoundOn = hydrated ? soundEnabled : true;

  const jumpTo = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#11151C]/75 text-[#FAF6EE] backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-10">
        {/* Editorial Wordmark */}
        <a
          href="#"
          className="flex items-baseline gap-2.5 focus:outline-none"
        >
          <span className="font-display text-xl font-bold tracking-tight text-white">
            ToyTale
          </span>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.22em] text-[#94A3B8] sm:inline">
            Edu · Play
          </span>
        </a>

        {/* Minimal Chapter Links */}
        <nav
          aria-label="Story chapters"
          className="hidden items-center gap-7 md:flex"
        >
          {CHAPTER_LINKS.map((chap) => (
            <button
              key={chap.id}
              onClick={() => jumpTo(`chapter-${chap.id}`)}
              className="group flex items-baseline gap-1.5 text-xs tracking-wide text-[#CBD5E1] transition-colors hover:text-white"
            >
              <span className="font-mono text-[10px] text-[#D96B43]">
                {chap.num}
              </span>
              <span className="font-medium">{chap.label}</span>
            </button>
          ))}
          <button
            onClick={() => jumpTo("playroom-collection")}
            className="text-xs font-medium tracking-wide text-[#CBD5E1] transition-colors hover:text-white"
          >
            Collection
          </button>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleCurrency}
            className="font-mono text-[11px] font-medium tracking-wider text-[#CBD5E1] transition hover:text-white"
            title="Switch currency between PKR and USD"
          >
            <span className={activeCurrency === "PKR" ? "text-[#F3A83B]" : ""}>
              PKR
            </span>
            <span className="mx-1.5 text-white/25">/</span>
            <span className={activeCurrency === "USD" ? "text-[#F3A83B]" : ""}>
              USD
            </span>
          </button>

          <button
            onClick={toggleSound}
            aria-label={isSoundOn ? "Mute sound" : "Enable sound"}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#CBD5E1] transition hover:border-white/35 hover:text-white"
          >
            {isSoundOn ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-white/40" />
            )}
          </button>

          <button
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-white transition hover:bg-[#D96B43] hover:border-[#D96B43]"
          >
            <span>CRATE</span>
            <span className="text-[#F3A83B]">({totalCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
