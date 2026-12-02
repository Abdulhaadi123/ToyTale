"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowDown,
  Blocks,
  Move,
  Orbit,
  Plus,
  Rocket,
  RotateCcw,
} from "lucide-react";
import { TOY_CATALOG } from "@/data/toys";
import { formatToyPrice } from "@/lib/currency";
import { playSwitchClick, playWoodTapSound } from "@/lib/audio";
import { useToyBoxStore } from "@/store/useToyBoxStore";
import { useHydrated } from "@/hooks/useHydrated";
import { useDragDrop } from "./DragDropProvider";

interface ToyBlockBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  va: number;
  shape: "circle" | "square" | "triangle" | "star";
  color: string;
}

const BLOCK_COLORS = ["#FFB800", "#FF5A36", "#3D9970", "#2563EB", "#E8B986"];
const BLOCK_SHAPES: ToyBlockBody["shape"][] = [
  "circle",
  "square",
  "triangle",
  "star",
];

function createBlock(w: number, startY?: number): ToyBlockBody {
  return {
    x: 60 + Math.random() * Math.max(200, w - 120),
    y: startY ?? -30 - Math.random() * 180,
    vx: (Math.random() - 0.5) * 4,
    vy: Math.random() * 2,
    size: 20 + Math.random() * 18,
    angle: Math.random() * Math.PI * 2,
    va: (Math.random() - 0.5) * 0.06,
    shape: BLOCK_SHAPES[Math.floor(Math.random() * BLOCK_SHAPES.length)],
    color: BLOCK_COLORS[Math.floor(Math.random() * BLOCK_COLORS.length)],
  };
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  b: ToyBlockBody
) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = b.color;
  ctx.strokeStyle = "#141923";
  ctx.lineWidth = 2.4;

  if (b.shape === "circle") {
    ctx.beginPath();
    ctx.arc(0, 0, b.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.beginPath();
    ctx.arc(-b.size * 0.3, -b.size * 0.3, b.size * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.shape === "square") {
    const r = 7;
    const s = b.size * 1.65;
    const half = s / 2;
    ctx.beginPath();
    ctx.roundRect(-half, -half, s, s, r);
    ctx.fill();
    ctx.stroke();
  } else if (b.shape === "triangle") {
    const r = b.size * 1.15;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // 5-point star
    const outer = b.size * 1.18;
    const inner = b.size * 0.52;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

const FEATURED_HERO_TOYS = [
  {
    id: "rainbow-stacker",
    worldAnchor: "chapter-0-3",
    worldName: "0–3 Meadow",
    bubble: "Stack & Tap Music!",
    tagColor: "#3D9970",
    tiltClass: "-rotate-3",
  },
  {
    id: "wooden-rocket",
    worldAnchor: "chapter-3-8",
    worldName: "3–8 Spacepad",
    bubble: "Ready for Liftoff!",
    tagColor: "#FF5A36",
    tiltClass: "rotate-2",
  },
  {
    id: "coding-bot",
    worldAnchor: "chapter-8+",
    worldName: "8+ Maker Lab",
    bubble: "Code Me IRL!",
    tagColor: "#2563EB",
    tiltClass: "-rotate-2",
  },
];

export function HeroSection() {
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const blocksRef = useRef<ToyBlockBody[]>([]);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -999,
    y: -999,
    active: false,
  });
  const zeroGravityRef = useRef(false);

  const [zeroGravity, setZeroGravity] = useState(false);
  const [blockCount, setBlockCount] = useState(14);
  const [selectedHeroIdx, setSelectedHeroIdx] = useState(1); // default Rocket!

  const hydrated = useHydrated();
  const currency = useToyBoxStore((s) => s.currency);
  const soundEnabled = useToyBoxStore((s) => s.soundEnabled);
  const { startToyDrag, quickAddToy } = useDragDrop();

  const displayCurrency = hydrated ? currency : "PKR";

  useEffect(() => {
    zeroGravityRef.current = zeroGravity;
  }, [zeroGravity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = containerRef.current;
    if (!canvas || !section) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = section.clientWidth;
    let height = section.clientHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = section.clientWidth;
      height = section.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    blocksRef.current = Array.from({ length: 14 }, (_, i) =>
      createBlock(width, 60 + i * 22)
    );

    const step = () => {
      ctx.clearRect(0, 0, width, height);
      const bodies = blocksRef.current;
      const gravity = zeroGravityRef.current ? -0.04 : 0.34;
      const floorY = height - 18;

      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.vy += gravity;

        // Gentle mouse sweep repulsion so kids can scatter toys with cursor!
        if (pointerRef.current.active) {
          const dx = b.x - pointerRef.current.x;
          const dy = b.y - pointerRef.current.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 115 && dist > 1) {
            const force = ((115 - dist) / 115) * 1.9;
            b.vx += (dx / dist) * force;
            b.vy += (dy / dist) * force;
            b.va += (Math.random() - 0.5) * 0.04;
          }
        }

        b.vx *= 0.992;
        b.vy *= 0.994;
        b.x += b.vx;
        b.y += b.vy;
        b.angle += b.va;
        b.va *= 0.985;

        // Wall collisions
        if (b.x - b.size < 8) {
          b.x = 8 + b.size;
          b.vx = Math.abs(b.vx) * 0.72;
        } else if (b.x + b.size > width - 8) {
          b.x = width - 8 - b.size;
          b.vx = -Math.abs(b.vx) * 0.72;
        }

        // Ceiling & floor
        if (b.y - b.size < 14) {
          b.y = 14 + b.size;
          b.vy = Math.abs(b.vy) * 0.65;
        } else if (b.y + b.size > floorY) {
          b.y = floorY - b.size;
          b.vy = -Math.abs(b.vy) * 0.64;
          if (Math.abs(b.vy) < 0.7) b.vy = 0;
          b.vx *= 0.96;
        }
      }

      // Simple pair collisions between blocks
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.size + b.size;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < minDist) {
            const overlap = (minDist - dist) * 0.5;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const impulse = velAlongNormal * 0.75;
              a.vx += impulse * nx;
              a.vy += impulse * ny;
              b.vx -= impulse * nx;
              b.vy -= impulse * ny;
            }
          }
        }
      }

      for (const b of bodies) {
        drawShape(ctx, b);
      }

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const handleDropMoreBlocks = useCallback(() => {
    const section = containerRef.current;
    const width = section?.clientWidth ?? 1000;
    const extra = Array.from({ length: 6 }, () => createBlock(width, 20));
    const next = [...blocksRef.current, ...extra].slice(-32);
    blocksRef.current = next;
    setBlockCount(next.length);
    playWoodTapSound(soundEnabled);
  }, [soundEnabled]);

  const handleToggleZeroG = useCallback(() => {
    setZeroGravity((prev) => {
      const next = !prev;
      if (next) {
        blocksRef.current.forEach((b) => {
          b.vy -= 3 + Math.random() * 4;
          b.vx += (Math.random() - 0.5) * 4;
        });
      }
      return next;
    });
    playSwitchClick(soundEnabled);
  }, [soundEnabled]);

  const handleResetBlocks = useCallback(() => {
    const width = containerRef.current?.clientWidth ?? 1000;
    setZeroGravity(false);
    const fresh = Array.from({ length: 14 }, (_, i) =>
      createBlock(width, 40 + i * 18)
    );
    blocksRef.current = fresh;
    setBlockCount(fresh.length);
    playWoodTapSound(soundEnabled);
  }, [soundEnabled]);

  const activeFeature = FEATURED_HERO_TOYS[selectedHeroIdx];
  const activeToy =
    TOY_CATALOG.find((t) => t.id === activeFeature.id) ?? TOY_CATALOG[0];

  const jumpToWorld = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      ref={containerRef}
      onPointerMove={(e) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        pointerRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      className="playroom-dots relative overflow-hidden border-b-2 border-[#141923] bg-[#FFF9EF] pb-14 pt-8 lg:min-h-[88vh] lg:pb-20 lg:pt-12"
    >
      {/* Live Playable Physics Toy Block Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-0 opacity-85"
      />

      {/* Foreground Playroom Grid */}
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left: Joyful Playable Story Launchpad */}
        <div className="lg:col-span-6">
          <div className="toy-border-sm inline-flex items-center gap-2 rounded-full bg-[#FFB800] px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#141923]">
            <span>Sweep cursor to bounce blocks!</span>
          </div>

          <h1 className="font-display mt-5 text-5xl font-bold leading-[0.98] tracking-tight text-[#141923] sm:text-6xl lg:text-[4.25rem]">
            Toys that turn{" "}
            <span className="inline-block -rotate-1 rounded-2xl border-2 border-[#141923] bg-[#FF5A36] px-3 py-0.5 text-white shadow-[4px_4px_0px_#141923]">
              playtime
            </span>{" "}
            into an adventure.
          </h1>

          <p className="mt-5 max-w-xl rounded-2xl border-2 border-[#141923]/15 bg-white/85 p-4 text-base font-medium leading-relaxed text-[#2C374B] backdrop-blur-xs">
            Explore 3 interactive toy worlds built for ages{" "}
            <strong className="text-[#3D9970]">0–3</strong>,{" "}
            <strong className="text-[#FF5A36]">3–8</strong>, and{" "}
            <strong className="text-[#2563EB]">8+</strong>. Play inside each
            chapter, then grab &amp; drag your favorite toys into the Crate!
          </p>

          {/* Interactive Physics Playground Toolbar */}
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDropMoreBlocks}
              className="inline-flex items-center gap-2 rounded-full border-2 border-[#141923] bg-[#3D9970] px-4 py-2.5 font-display text-sm font-bold text-white shadow-[3px_3px_0px_#141923] transition hover:-translate-y-0.5 active:translate-y-0"
            >
              <Blocks className="h-4 w-4" />
              Drop Toy Blocks ({blockCount})
            </button>

            <button
              type="button"
              onClick={handleToggleZeroG}
              className={`inline-flex items-center gap-2 rounded-full border-2 border-[#141923] px-4 py-2.5 font-display text-sm font-bold shadow-[3px_3px_0px_#141923] transition hover:-translate-y-0.5 active:translate-y-0 ${
                zeroGravity
                  ? "bg-[#2563EB] text-white"
                  : "bg-white text-[#141923]"
              }`}
            >
              <Orbit className="h-4 w-4" />
              {zeroGravity ? "Space Mode: ON" : "Zero Gravity"}
            </button>

            <button
              type="button"
              onClick={handleResetBlocks}
              aria-label="Reset toy blocks"
              title="Reset sandbox blocks"
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#141923] bg-white text-[#141923] shadow-[3px_3px_0px_#141923] transition hover:bg-[#FFF0CC]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          {/* Primary CTA to Scroll Adventure */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => jumpToWorld("chapter-0-3")}
              className="inline-flex items-center gap-2 rounded-full border-2 border-[#141923] bg-[#141923] px-6 py-3 font-display text-base font-bold text-[#FFB800] shadow-[4px_4px_0px_#FF5A36] transition hover:-translate-y-0.5"
            >
              Start the Story Adventure
              <ArrowDown className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right: Playable Sticker Showcase + Quick Drag Demo */}
        <div className="lg:col-span-6">
          <div className="toy-border relative rounded-[2rem] bg-white/95 p-5 backdrop-blur-xs sm:p-6">
            {/* Top Header */}
            <div className="flex items-center justify-between gap-2">
              <span
                className="rounded-full border-2 border-[#141923] px-3 py-1 font-mono text-xs font-bold text-white"
                style={{ backgroundColor: activeFeature.tagColor }}
              >
                {activeFeature.bubble}
              </span>
              <span className="font-mono text-xs font-bold text-[#5A6577]">
                Ages {activeToy.ageLabel}
              </span>
            </div>

            {/* Grabbable Main Hero Toy Frame */}
            <div className="mt-4 grid items-center gap-5 sm:grid-cols-12">
              <motion.div
                key={activeToy.id}
                initial={{ scale: 0.92, rotate: -3, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 280, damping: 20 }}
                onPointerDown={(e) => startToyDrag(activeToy, e)}
                className="group relative aspect-square cursor-grab select-none overflow-hidden rounded-2xl border-2 border-[#141923] bg-[#FAF6EE] shadow-[4px_4px_0px_#141923] active:cursor-grabbing sm:col-span-7"
              >
                <Image
                  src={activeToy.image}
                  alt={activeToy.name}
                  fill
                  sizes="(max-width: 768px) 80vw, 320px"
                  draggable={false}
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span
                  className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-[#141923] bg-[#FFB800] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#141923]"
                  style={{ touchAction: "none" }}
                >
                  <Move className="h-3 w-3" />
                  Grab &amp; Drag to Crate
                </span>
              </motion.div>

              <div className="flex flex-col justify-between sm:col-span-5">
                <div>
                  <h2 className="font-display text-2xl font-bold leading-tight text-[#141923]">
                    {activeToy.name}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#475366]">
                    {activeToy.storyLine}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="font-mono text-xl font-bold text-[#141923]">
                    {formatToyPrice(
                      activeToy.priceUSD,
                      activeToy.pricePKR,
                      displayCurrency
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) =>
                      quickAddToy(activeToy, e.clientX, e.clientY)
                    }
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#141923] bg-[#FF5A36] px-4 py-2.5 font-display text-sm font-bold text-white shadow-[3px_3px_0px_#141923] transition hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <Plus className="h-4 w-4" />
                    Pack in Crate
                  </button>

                  <button
                    type="button"
                    onClick={() => jumpToWorld(activeFeature.worldAnchor)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#141923] bg-[#FAF6EE] px-4 py-2 font-mono text-xs font-bold text-[#141923] transition hover:bg-[#FFF0CC]"
                  >
                    <Rocket className="h-3.5 w-3.5 text-[#FF5A36]" />
                    Visit {activeFeature.worldName} →
                  </button>
                </div>
              </div>
            </div>

            {/* 3 Clickable World Toy Tabs */}
            <div className="mt-5 grid grid-cols-3 gap-2.5 border-t-2 border-[#141923]/10 pt-4">
              {FEATURED_HERO_TOYS.map((item, idx) => {
                const toy = TOY_CATALOG.find((t) => t.id === item.id);
                if (!toy) return null;
                const active = idx === selectedHeroIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedHeroIdx(idx);
                      playWoodTapSound(soundEnabled);
                    }}
                    className={`flex items-center gap-2 rounded-xl border-2 p-2 text-left transition ${
                      active
                        ? "border-[#141923] bg-[#FFF0CC] shadow-[2px_2px_0px_#141923]"
                        : "border-[#141923]/15 bg-white hover:border-[#141923]"
                    }`}
                  >
                    <Image
                      src={toy.image}
                      alt={toy.name}
                      width={36}
                      height={36}
                      className="h-9 w-9 shrink-0 rounded-lg border border-[#141923]/20 object-cover"
                    />
                    <div className="min-w-0">
                      <span
                        className="block font-mono text-[10px] font-bold"
                        style={{ color: item.tagColor }}
                      >
                        {toy.ageGroup} yrs
                      </span>
                      <span className="block truncate font-display text-xs font-bold text-[#141923]">
                        {toy.name.split(" ")[0]}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
