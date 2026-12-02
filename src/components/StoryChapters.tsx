"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Box,
  Lightbulb,
  Move,
  Music,
  Play,
  Plus,
  Rocket,
  RotateCcw,
} from "lucide-react";
import { TOY_CATALOG, type ToyProduct } from "@/data/toys";
import { formatToyPrice } from "@/lib/currency";
import {
  playSwitchClick,
  playToyBoxDropSound,
  playXylophoneNote,
} from "@/lib/audio";
import { useToyBoxStore } from "@/store/useToyBoxStore";
import { useHydrated } from "@/hooks/useHydrated";
import { useDragDrop } from "./DragDropProvider";

gsap.registerPlugin(ScrollTrigger);

const RAINBOW_KEYS = [
  { label: "DO", color: "#8FB6C9", width: "w-full" },
  { label: "RE", color: "#EFE2CC", width: "w-[86%]" },
  { label: "MI", color: "#FFB800", width: "w-[72%]" },
  { label: "FA", color: "#FF5A36", width: "w-[58%]" },
  { label: "SOL", color: "#3D9970", width: "w-[44%]" },
];

function TactileToyCard({
  toy,
  dark = false,
}: {
  toy: ToyProduct;
  dark?: boolean;
}) {
  const hydrated = useHydrated();
  const currency = useToyBoxStore((s) => s.currency);
  const items = useToyBoxStore((s) => s.items);
  const setInspectingToy = useToyBoxStore((s) => s.setInspectingToy);
  const { startToyDrag, quickAddToy, activeDragToy } = useDragDrop();

  const displayCurrency = hydrated ? currency : "PKR";
  const inBoxQty = hydrated
    ? items.find((i) => i.toy.id === toy.id)?.quantity ?? 0
    : 0;
  const isDraggingThis = activeDragToy?.id === toy.id;

  return (
    <article
      className={`story-toy-card flex flex-col justify-between rounded-[1.75rem] border-2 border-[#141923] p-4 shadow-[5px_5px_0px_#141923] transition-transform duration-300 hover:-translate-y-1 sm:p-5 ${
        dark ? "bg-[#1A2238] text-white" : "bg-white text-[#141923]"
      }`}
    >
      <div>
        {/* Grabbable Studio Image */}
        <div
          onPointerDown={(e) => startToyDrag(toy, e)}
          className={`group relative aspect-[4/3] w-full cursor-grab select-none overflow-hidden rounded-2xl border-2 border-[#141923] bg-[#FAF6EE] active:cursor-grabbing ${
            isDraggingThis ? "scale-95 opacity-35" : ""
          }`}
        >
          <Image
            src={toy.image}
            alt={toy.name}
            fill
            sizes="(max-width: 768px) 92vw, 480px"
            draggable={false}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />

          <span
            className="pointer-events-none absolute left-3 top-3 rounded-full border border-[#141923] px-3 py-1 font-mono text-[10px] font-bold uppercase text-white"
            style={{ backgroundColor: toy.accentHex }}
          >
            Ages {toy.ageLabel}
          </span>

          {inBoxQty > 0 && (
            <span className="pointer-events-none absolute right-3 top-3 rounded-full border border-[#141923] bg-[#FFB800] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#141923]">
              {inBoxQty} in Crate
            </span>
          )}

          <span
            className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-[#141923] bg-white/95 px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#141923]"
            style={{ touchAction: "none" }}
          >
            <Move className="h-3 w-3 text-[#FF5A36]" />
            Grab &amp; Drag to Crate
          </span>
        </div>

        {/* Copy */}
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] opacity-75">
            <span>{toy.piecesLabel}</span>
            <span>{toy.skills.slice(0, 2).join(" · ")}</span>
          </div>
          <h3 className="font-display mt-1.5 text-2xl font-bold leading-tight">
            {toy.name}
          </h3>
          <p
            className={`mt-2 text-sm leading-relaxed ${
              dark ? "text-[#CBD5E1]" : "text-[#475366]"
            }`}
          >
            {toy.storyLine}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div
        className={`mt-5 flex items-center justify-between gap-3 border-t-2 pt-4 ${
          dark ? "border-white/15" : "border-[#141923]/10"
        }`}
      >
        <div>
          <span className="font-mono text-xl font-bold">
            {formatToyPrice(toy.priceUSD, toy.pricePKR, displayCurrency)}
          </span>
          <span className="ml-2 font-mono text-[11px] opacity-65">
            {displayCurrency === "PKR"
              ? `$${toy.priceUSD}`
              : `Rs ${toy.pricePKR.toLocaleString("en-PK")}`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setInspectingToy(toy)}
            className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141923] px-3 py-2 font-mono text-xs font-bold shadow-[2px_2px_0px_#141923] transition hover:-translate-y-0.5 ${
              dark
                ? "bg-[#24304E] text-white"
                : "bg-[#FAF6EE] text-[#141923]"
            }`}
          >
            <Box className="h-3.5 w-3.5 text-[#FFB800]" />
            3D
          </button>

          <button
            type="button"
            onClick={(e) => quickAddToy(toy, e.clientX, e.clientY)}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141923] bg-[#FF5A36] px-4 py-2 font-display text-sm font-bold text-white shadow-[2px_2px_0px_#141923] transition hover:-translate-y-0.5 active:translate-y-0"
          >
            <Plus className="h-4 w-4" />
            Pack
          </button>
        </div>
      </div>
    </article>
  );
}

export function StoryChapters() {
  const rootRef = useRef<HTMLDivElement>(null);

  // World 01 scroll refs + Xylophone state
  const world1Ref = useRef<HTMLElement>(null);
  const hillsRef = useRef<SVGSVGElement>(null);
  const rainbowScrollRef = useRef<HTMLDivElement>(null);
  const [activeNoteIdx, setActiveNoteIdx] = useState<number | null>(null);

  // World 02 scroll refs + Rocket Launch mini-game state
  const world2Ref = useRef<HTMLElement>(null);
  const rocketTrackRef = useRef<HTMLDivElement>(null);
  const orbitRingRef = useRef<SVGCircleElement>(null);
  const [launchState, setLaunchState] = useState<
    "ready" | "3" | "2" | "1" | "launched"
  >("ready");

  // World 03 scroll refs + Interactive Circuit & Bot Maze state
  const world3Ref = useRef<HTMLElement>(null);
  const traceSvgRef = useRef<SVGSVGElement>(null);
  const [circuitPowered, setCircuitPowered] = useState(true);
  const [botPos, setBotPos] = useState<{ r: number; c: number }>({
    r: 2,
    c: 0,
  });

  const soundEnabled = useToyBoxStore((s) => s.soundEnabled);

  const ch1Toys = TOY_CATALOG.filter((t) => t.ageGroup === "0-3");
  const ch2Toys = TOY_CATALOG.filter((t) => t.ageGroup === "3-8");
  const ch3Toys = TOY_CATALOG.filter((t) => t.ageGroup === "8+");

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let lenis: Lenis | null = null;
    let rafId = 0;

    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        touchMultiplier: 1.3,
      });

      lenis.on("scroll", ScrollTrigger.update);
      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    const ctx = gsap.context(() => {
      if (prefersReduced) return;

      // World 01: Hills rise smoothly as you scroll through Meadow
      if (world1Ref.current && hillsRef.current) {
        gsap.fromTo(
          hillsRef.current,
          { y: 90 },
          {
            y: -10,
            ease: "none",
            scrollTrigger: {
              trigger: world1Ref.current,
              start: "top bottom",
              end: "center center",
              scrub: 1,
            },
          }
        );
      }

      if (world1Ref.current && rainbowScrollRef.current) {
        gsap.fromTo(
          rainbowScrollRef.current,
          { y: 40, rotation: -6 },
          {
            y: -15,
            rotation: 2,
            ease: "none",
            scrollTrigger: {
              trigger: world1Ref.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          }
        );
      }

      // World 02: Rocket lifts vertically & Orbit draws continuously on scroll!
      if (world2Ref.current && rocketTrackRef.current) {
        gsap.fromTo(
          rocketTrackRef.current,
          { y: 65, rotation: -4 },
          {
            y: -45,
            rotation: 4,
            ease: "none",
            scrollTrigger: {
              trigger: world2Ref.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          }
        );
      }

      if (world2Ref.current && orbitRingRef.current) {
        gsap.fromTo(
          orbitRingRef.current,
          { strokeDashoffset: 900 },
          {
            strokeDashoffset: 0,
            ease: "none",
            scrollTrigger: {
              trigger: world2Ref.current,
              start: "top 85%",
              end: "center 30%",
              scrub: 1,
            },
          }
        );
      }

      // World 03: Blueprint Circuit traces draw along scroll
      if (world3Ref.current && traceSvgRef.current) {
        const lines =
          traceSvgRef.current.querySelectorAll<SVGGeometryElement>(".bp-trace");
        lines.forEach((line) => {
          gsap.fromTo(
            line,
            { strokeDashoffset: 700 },
            {
              strokeDashoffset: 0,
              ease: "none",
              scrollTrigger: {
                trigger: world3Ref.current,
                start: "top 85%",
                end: "center 35%",
                scrub: 1,
              },
            }
          );
        });
      }

      // Card entrance pop
      gsap.utils.toArray<HTMLElement>(".story-toy-card").forEach((card) => {
        gsap.fromTo(
          card,
          { y: 42, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: "power2.out",
            scrollTrigger: {
              trigger: card,
              start: "top 86%",
              once: true,
            },
          }
        );
      });
    }, rootRef);

    return () => {
      ctx.revert();
      if (rafId) cancelAnimationFrame(rafId);
      lenis?.destroy();
    };
  }, []);

  const handleXylophoneTap = (idx: number) => {
    setActiveNoteIdx(idx);
    playXylophoneNote(idx, soundEnabled);
    setTimeout(() => setActiveNoteIdx(null), 260);
  };

  const handleTriggerLaunch = () => {
    if (launchState !== "ready" && launchState !== "launched") return;
    playSwitchClick(soundEnabled);
    setLaunchState("3");
    setTimeout(() => {
      playSwitchClick(soundEnabled);
      setLaunchState("2");
    }, 450);
    setTimeout(() => {
      playSwitchClick(soundEnabled);
      setLaunchState("1");
    }, 900);
    setTimeout(() => {
      setLaunchState("launched");
      playToyBoxDropSound(soundEnabled);
      confetti({
        particleCount: 45,
        spread: 80,
        origin: { y: 0.55 },
        colors: ["#FF5A36", "#FFB800", "#FFFFFF"],
        disableForReducedMotion: true,
      });
      setTimeout(() => setLaunchState("ready"), 2200);
    }, 1350);
  };

  const moveBot = (dr: number, dc: number) => {
    playSwitchClick(soundEnabled);
    setBotPos((prev) => {
      const nr = Math.max(0, Math.min(2, prev.r + dr));
      const nc = Math.max(0, Math.min(2, prev.c + dc));
      if (nr === 0 && nc === 2) {
        playToyBoxDropSound(soundEnabled);
      }
      return { r: nr, c: nc };
    });
  };

  return (
    <div ref={rootRef} className="relative">
      {/* =================================================================
          WORLD 01 — AGES 0–3 · WOODEN MEADOW + MUSICAL XYLOPHONE RAINBOW
      ================================================================= */}
      <section
        id="chapter-0-3"
        ref={world1Ref}
        className="relative overflow-hidden border-b-2 border-[#141923] bg-[#E8F4EC] pb-20 pt-16 lg:py-24"
      >
        {/* Scroll-Scrubbed Rolling Meadow Hills */}
        <svg
          ref={hillsRef}
          viewBox="0 0 1440 240"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full"
          fill="none"
        >
          <path
            d="M0 160 C320 40, 620 220, 980 110 C1200 45, 1340 130, 1440 90 L1440 240 L0 240 Z"
            fill="#CBE5D3"
          />
          <path
            d="M0 190 C380 110, 760 235, 1440 140 L1440 240 L0 240 Z"
            fill="#B5D8C1"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Story Narrative */}
            <div className="lg:col-span-6">
              <span className="toy-border-sm inline-block rounded-full bg-[#3D9970] px-4 py-1 font-mono text-xs font-bold uppercase tracking-wider text-white">
                World 01 · Ages 0–3
              </span>
              <h2 className="font-display mt-4 text-4xl font-bold leading-[1.05] text-[#141923] sm:text-5xl">
                The Wooden Meadow: Touch, Stack &amp; Listen.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#2C374B]">
                Before kids read words, they read shapes, balance, and sound.
                Tap our interactive rainbow xylophone right here—then grab a
                Montessori toy off the shelf into your Crate!
              </p>
            </div>

            {/* Playable Interactive Musical Rainbow Xylophone */}
            <div className="lg:col-span-6">
              <div
                ref={rainbowScrollRef}
                className="toy-border rounded-[2rem] bg-white p-5 sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#3D9970]">
                    <Music className="h-4 w-4" />
                    PLAYABLE RAINBOW BAR — TAP TO PLAY NOTES!
                  </span>
                </div>

                <div className="mt-4 flex flex-col items-center gap-2.5">
                  {RAINBOW_KEYS.map((bar, idx) => {
                    const isPlaying = activeNoteIdx === idx;
                    return (
                      <motion.button
                        key={bar.label}
                        type="button"
                        onClick={() => handleXylophoneTap(idx)}
                        animate={{
                          scale: isPlaying ? 1.05 : 1,
                          y: isPlaying ? -3 : 0,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 500,
                          damping: 18,
                        }}
                        className={`${bar.width} flex items-center justify-between rounded-full border-2 border-[#141923] px-4 py-2.5 font-mono text-xs font-bold text-[#141923] shadow-[3px_3px_0px_#141923] transition hover:brightness-105`}
                        style={{ backgroundColor: bar.color }}
                      >
                        <span>{bar.label}</span>
                        <span>● ●</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 2 Cohesive Studio Toy Cards */}
          <div className="mt-12 grid gap-8 md:grid-cols-2">
            {ch1Toys.map((toy) => (
              <TactileToyCard key={toy.id} toy={toy} />
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          WORLD 02 — AGES 3–8 · STARBOUND SPACEPAD + ROCKET LAUNCHER
      ================================================================= */}
      <section
        id="chapter-3-8"
        ref={world2Ref}
        className="relative overflow-hidden border-b-2 border-[#141923] bg-[#1B224B] pb-20 pt-16 text-white lg:py-24"
      >
        {/* Scroll-Drawn Orbital Ring */}
        <svg
          viewBox="0 0 600 600"
          className="pointer-events-none absolute -right-24 top-10 h-[520px] w-[520px] opacity-35"
          fill="none"
        >
          <circle
            ref={orbitRingRef}
            cx="300"
            cy="300"
            r="240"
            stroke="#FFB800"
            strokeWidth="3"
            strokeDasharray="900"
            strokeDashoffset="900"
          />
          <circle
            cx="300"
            cy="300"
            r="165"
            stroke="#FFFFFF"
            strokeOpacity="0.25"
            strokeDasharray="8 12"
            strokeWidth="2"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="toy-border-sm inline-block rounded-full bg-[#FF5A36] px-4 py-1 font-mono text-xs font-bold uppercase tracking-wider text-white">
                World 02 · Ages 3–8
              </span>
              <h2 className="font-display mt-4 text-4xl font-bold leading-[1.05] text-white sm:text-5xl">
                Starbound Spacepad: Build &amp; Blast Off.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#CBD5E1]">
                Imagination shoots upward here. Watch the rocket rise as you
                scroll—or press Ignite Countdown for liftoff, then drag our
                magnetic rocket or planet board into your Crate.
              </p>
            </div>

            {/* Playable Interactive Rocket Launchpad Widget */}
            <div className="lg:col-span-6">
              <div
                ref={rocketTrackRef}
                className="relative flex flex-col items-center justify-between gap-4 rounded-[2rem] border-2 border-[#141923] bg-[#242D61] p-6 shadow-[5px_5px_0px_#141923] sm:flex-row"
              >
                <div className="text-center sm:text-left">
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#FFB800]">
                    Mission Control
                  </span>
                  <h3 className="font-display mt-1 text-2xl font-bold text-white">
                    {launchState === "ready"
                      ? "Ready on Launchpad"
                      : launchState === "launched"
                      ? "LIFTOFF ACHIEVED!"
                      : `Launching in ${launchState}...`}
                  </h3>
                  <button
                    type="button"
                    onClick={handleTriggerLaunch}
                    className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-[#141923] bg-[#FFB800] px-5 py-2.5 font-display text-sm font-bold text-[#141923] shadow-[3px_3px_0px_#141923] transition hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <Rocket className="h-4 w-4 text-[#FF5A36]" />
                    {launchState === "ready"
                      ? "Ignite Countdown!"
                      : "Launching..."}
                  </button>
                </div>

                {/* Animated Launch Mini Rocket SVG */}
                <motion.div
                  animate={
                    launchState === "launched"
                      ? { y: -110, scale: 1.1, opacity: 0 }
                      : launchState !== "ready"
                      ? { x: [-3, 3, -3, 3, 0], y: 0, opacity: 1 }
                      : { y: [0, -6, 0], opacity: 1 }
                  }
                  transition={
                    launchState === "ready"
                      ? { repeat: Infinity, duration: 2.4 }
                      : { duration: 0.55 }
                  }
                  className="flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border-2 border-white/15 bg-[#161C3D]"
                >
                  <svg viewBox="0 0 80 100" className="h-24 w-24" fill="none">
                    <path d="M40 8 L56 36 H24 L40 8 Z" fill="#E8B986" />
                    <rect x="24" y="36" width="32" height="22" fill="#2563EB" />
                    <rect x="24" y="58" width="32" height="16" fill="#FFB800" />
                    <circle cx="40" cy="47" r="6" fill="#FFFFFF" />
                    <path d="M24 58 L14 76 H24 Z" fill="#FF5A36" />
                    <path d="M56 58 L66 76 H56 Z" fill="#FF5A36" />
                    {launchState !== "ready" && (
                      <path
                        d="M31 74 L40 96 L49 74 Z"
                        fill="#FFB800"
                      />
                    )}
                  </svg>
                </motion.div>
              </div>
            </div>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2">
            {ch2Toys.map((toy) => (
              <TactileToyCard key={toy.id} toy={toy} dark />
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          WORLD 03 — AGES 8+ · MAKER LAB + CIRCUIT & CODE-BOT RUNNER
      ================================================================= */}
      <section
        id="chapter-8+"
        ref={world3Ref}
        className="blueprint-grid relative overflow-hidden border-b-2 border-[#141923] bg-[#EEF4FF] pb-24 pt-16 lg:py-24"
      >
        {/* Scroll-Drawn Blueprint Schematic Overlay */}
        <svg
          ref={traceSvgRef}
          viewBox="0 0 1200 220"
          className="pointer-events-none absolute inset-x-0 top-0 h-52 w-full opacity-35"
          fill="none"
        >
          <path
            className="bp-trace"
            d="M0 90 H320 L380 150 H820 L880 70 H1200"
            stroke="#2563EB"
            strokeWidth="3"
            strokeDasharray="700"
            strokeDashoffset="700"
          />
          <circle
            className="bp-trace"
            cx="380"
            cy="150"
            r="10"
            fill="#FFB800"
            stroke="#141923"
            strokeWidth="2"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="toy-border-sm inline-block rounded-full bg-[#2563EB] px-4 py-1 font-mono text-xs font-bold uppercase tracking-wider text-white">
                World 03 · Ages 8+
              </span>
              <h2 className="font-display mt-4 text-4xl font-bold leading-[1.05] text-[#141923] sm:text-5xl">
                The Maker Lab: Wire, Code &amp; Invent.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#2C374B]">
                Real switches, real electricity, and real robot logic—with zero
                screens needed. Test the mini circuit switch and guide TactileBot
                to the goal star right here!
              </p>
            </div>

            {/* Playable Interactive Circuit + Mini Bot Grid Lab */}
            <div className="lg:col-span-7">
              <div className="toy-border grid gap-5 rounded-[2rem] bg-white p-5 sm:grid-cols-2 sm:p-6">
                {/* Interactive Power Switch */}
                <div className="flex flex-col justify-between rounded-2xl border-2 border-[#141923] bg-[#FFF9EF] p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#2563EB]">
                      CIRCUIT TEST
                    </span>
                    <Lightbulb
                      className={`h-6 w-6 transition-all ${
                        circuitPowered
                          ? "fill-[#FFB800] text-[#141923] drop-shadow-[0_0_12px_rgba(255,184,0,0.9)]"
                          : "text-[#94A3B8]"
                      }`}
                    />
                  </div>
                  <p className="mt-2 font-display text-lg font-bold text-[#141923]">
                    {circuitPowered ? "Beacon: LIT!" : "Circuit: OPEN"}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playSwitchClick(soundEnabled);
                      setCircuitPowered((v) => !v);
                    }}
                    className={`mt-3 rounded-xl border-2 border-[#141923] px-4 py-2 font-mono text-xs font-bold shadow-[2px_2px_0px_#141923] transition ${
                      circuitPowered
                        ? "bg-[#FFB800] text-[#141923]"
                        : "bg-white text-[#141923]"
                    }`}
                  >
                    {circuitPowered ? "FLIP SWITCH OFF" : "FLIP SWITCH ON"}
                  </button>
                </div>

                {/* Mini Steer-the-Bot Maze */}
                <div className="rounded-2xl border-2 border-[#141923] bg-[#EEF4FF] p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#141923]">
                      STEER BOT TO ★
                    </span>
                    <button
                      type="button"
                      onClick={() => setBotPos({ r: 2, c: 0 })}
                      aria-label="Reset bot position"
                      className="text-[#5A6577] hover:text-[#141923]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* 3x3 Grid */}
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                    {[0, 1, 2].map((r) =>
                      [0, 1, 2].map((c) => {
                        const isBot = botPos.r === r && botPos.c === c;
                        const isGoal = r === 0 && c === 2;
                        return (
                          <div
                            key={`${r}-${c}`}
                            className={`flex h-9 items-center justify-center rounded-lg border-2 border-[#141923]/20 font-mono text-xs font-bold ${
                              isBot
                                ? "border-[#141923] bg-[#3D9970] text-white"
                                : isGoal
                                ? "border-[#141923] bg-[#FFB800] text-[#141923]"
                                : "bg-white"
                            }`}
                          >
                            {isBot ? "BOT" : isGoal ? "★" : ""}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Direction Controls */}
                  <div className="mt-2.5 flex justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveBot(-1, 0)}
                      className="rounded-lg border-2 border-[#141923] bg-white px-2.5 py-1 font-mono text-xs font-bold hover:bg-[#FFB800]"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveBot(1, 0)}
                      className="rounded-lg border-2 border-[#141923] bg-white px-2.5 py-1 font-mono text-xs font-bold hover:bg-[#FFB800]"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => moveBot(0, -1)}
                      className="rounded-lg border-2 border-[#141923] bg-white px-2.5 py-1 font-mono text-xs font-bold hover:bg-[#FFB800]"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={() => moveBot(0, 1)}
                      className="rounded-lg border-2 border-[#141923] bg-white px-2.5 py-1 font-mono text-xs font-bold hover:bg-[#FFB800]"
                    >
                      →
                    </button>
                    {botPos.r === 0 && botPos.c === 2 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#3D9970] px-2 py-1 font-mono text-[10px] font-bold text-white">
                        <Play className="h-2.5 w-2.5" /> WON!
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2">
            {ch3Toys.map((toy) => (
              <TactileToyCard key={toy.id} toy={toy} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
