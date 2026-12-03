"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Box, ChevronLeft, ChevronRight } from "lucide-react";
import type { ToyProduct } from "@/data/toys";
import { cn } from "@/lib/cn";
import { closeUpTransform, fitTransform } from "@/lib/product";
import { useInView } from "@/hooks/useInView";
import { useFinePointer } from "@/hooks/useMediaQuery";
import { useWebGLSupport } from "@/hooks/useWebGL";
import { Boundary3D } from "@/components/three/Boundary3D";
import { DraggableToy } from "@/components/cart/DraggableToy";
import { StageShape } from "./StageShape";

const ToyViewer = dynamic(() => import("@/components/three/ToyViewer"), { ssr: false });

type View =
  | { id: "photo"; kind: "photo"; label: string; note: string }
  | { id: string; kind: "close"; label: string; note: string; x: number; y: number }
  | { id: "sketch"; kind: "sketch"; label: string; note: string };

const CLOSE_ZOOM = 1.85;
const CAMERA = "transform 900ms cubic-bezier(0.16, 1, 0.3, 1)";

interface ProductGalleryProps {
  toy: ToyProduct;
  /** "page" binds arrow keys and is sized for the product page; "modal" lives inside Quick Look */
  variant?: "page" | "modal";
  /** whether the photograph can be dragged into the Toy Box */
  draggable?: boolean;
  className?: string;
}

/**
 * One stage, many ways to look: the photograph, a close-up of each thing worth
 * noticing in it, and (where the browser allows) a 3D sketch you can pull apart.
 * Moving between views is a smooth camera move, never a hard cut.
 */
export function ProductGallery({
  toy,
  variant = "page",
  draggable = true,
  className,
}: ProductGalleryProps) {
  const webgl = useWebGLSupport();
  const fine = useFinePointer();
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, "100px");
  const explode = useRef(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [amount, setAmount] = useState(0);

  const views = useMemo<View[]>(() => {
    const list: View[] = [
      {
        id: "photo",
        kind: "photo",
        label: "The toy",
        note: draggable
          ? "Pick it up: drag the photo into your Toy Box."
          : "Step through the close-ups, or look at the 3D sketch.",
      },
      ...toy.hotspots.map<View>((h, i) => ({
        id: `close-${i}`,
        kind: "close",
        label: h.label,
        note: h.note,
        x: h.x,
        y: h.y,
      })),
    ];
    if (webgl) {
      list.push({
        id: "sketch",
        kind: "sketch",
        label: "3D sketch",
        note: "A storybook drawing of the idea, not the real toy. Drag it round, then pull it apart.",
      });
    }
    return list;
  }, [toy, webgl, draggable]);

  const current = Math.min(index, views.length - 1);
  const view = views[current];
  const go = (to: number) => setIndex((to + views.length) % views.length);

  const transform =
    view.kind === "close" ? closeUpTransform(view.x, view.y, CLOSE_ZOOM) : fitTransform(toy.focus);
  const showShape = view.kind === "photo";

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (variant !== "page") return;
    const t = e.target as HTMLElement;
    if (t.tagName === "INPUT") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(current + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(current - 1);
    }
  };

  // swipe between views on touch (the photo itself uses press-and-hold to drag, so there's no clash)
  const onPointerDown = (e: React.PointerEvent) => {
    swipe.current = e.pointerType === "touch" ? { x: e.clientX, y: e.clientY } : null;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || document.body.classList.contains("is-dragging")) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 48 && Math.abs(e.clientY - s.y) < 40) go(current + (dx < 0 ? 1 : -1));
  };

  const stage = (
    <div
      className="absolute inset-0 mix-blend-multiply"
      style={{ opacity: view.kind === "sketch" ? 0 : 1, transition: "opacity 400ms ease" }}
    >
      <Image
        src={toy.image}
        alt={`${toy.name}, photographed${view.kind === "close" ? `. Close-up: ${view.label}` : ""}`}
        fill
        sizes={variant === "modal" ? "(min-width: 1024px) 40rem, 90vw" : "(min-width: 1024px) 40rem, 92vw"}
        loading="eager"
        fetchPriority={variant === "page" ? "high" : "auto"}
        draggable={false}
        className="pointer-events-none object-cover"
        style={{ transform, transition: CAMERA }}
      />
    </div>
  );

  return (
    <div
      className={cn("w-full", className)}
      role="group"
      aria-roledescription="gallery"
      aria-label={`${toy.name}: photos and 3D sketch`}
      onKeyDown={onKeyDown}
    >
      <div
        ref={stageRef}
        className={cn(
          "gallery-stage relative isolate aspect-square overflow-hidden rounded-[2.2rem] shadow-paper ring-1 ring-ink/5",
          variant === "modal" && "gallery-stage-modal"
        )}
        style={{ backgroundColor: toy.tintHex, touchAction: "pan-y" }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        <StageShape toy={toy} className={showShape ? "opacity-100" : "opacity-0"} />

        {draggable ? (
          <DraggableToy
            toy={toy}
            label="Drag me"
            disabled={view.kind !== "photo"}
            className="absolute inset-0"
          >
            {stage}
          </DraggableToy>
        ) : (
          stage
        )}

        {view.kind === "sketch" && webgl && (
          <div className="fade-up absolute inset-0" data-cursor={fine ? "Turn" : undefined}>
            <Boundary3D
              fallback={
                <div className="grid h-full place-items-center p-8 text-center text-ink-soft">
                  The 3D sketch couldn&rsquo;t start on this device. The photo shows the real toy.
                </div>
              }
            >
              <ToyViewer
                active={inView}
                variant={toy.variant}
                explode={explode}
                accent={toy.accentHex}
                interactive={fine}
                eventSource={stageRef}
              />
            </Boundary3D>
          </div>
        )}
      </div>

      {/* what you're looking at, and the way to move on */}
      <div className={cn("flex items-start justify-between gap-6", variant === "modal" ? "mt-5" : "mt-6")}>
        <div className={cn("min-w-0 flex-1", variant === "modal" ? "min-h-[4.25rem]" : "min-h-[4.75rem]")} aria-live="polite">
          <p key={view.id} className="fade-up font-display text-[1.1rem] font-extrabold leading-tight">
            {view.label}
          </p>
          <p key={`${view.id}-note`} className="fade-up mt-1.5 max-w-[52ch] text-[0.95rem] leading-relaxed text-ink-soft">
            {view.note}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => go(current - 1)}
            aria-label="Previous view"
            className="grid h-10 w-10 place-items-center rounded-full bg-ink/8 transition-colors hover:bg-ink hover:text-bone"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="eyebrow w-12 text-center tabular-nums text-ink-soft">
            {current + 1} / {views.length}
          </span>
          <button
            type="button"
            onClick={() => go(current + 1)}
            aria-label="Next view"
            className="grid h-10 w-10 place-items-center rounded-full bg-ink/8 transition-colors hover:bg-ink hover:text-bone"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {view.kind === "sketch" && (
        <label className="mt-1 flex items-center gap-4 text-sm font-semibold text-ink-soft">
          <span className="whitespace-nowrap">Pull it apart</span>
          <input
            type="range"
            min={0}
            max={100}
            value={amount}
            onChange={(e) => {
              const v = Number(e.target.value);
              setAmount(v);
              explode.current = v / 100;
            }}
            className="h-2 w-full flex-1 cursor-pointer appearance-none rounded-full bg-ink/15 accent-clay"
            aria-label="Pull the 3D sketch apart"
          />
        </label>
      )}

      <ul className={cn("-mx-1.5 flex gap-3 overflow-x-auto px-1.5 py-1.5 no-scrollbar", variant === "modal" ? "mt-3" : "mt-5")} aria-label="Choose a view">
        {views.map((v, i) => {
          const active = i === current;
          return (
            <li key={v.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show: ${v.label}`}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "relative block h-[4.25rem] w-[4.25rem] overflow-hidden rounded-2xl ring-2 ring-offset-2 ring-offset-paper transition-all duration-300",
                  variant === "page" && "sm:h-[4.75rem] sm:w-[4.75rem]",
                  active ? "ring-ink" : "ring-transparent opacity-80 hover:opacity-100 hover:ring-ink/30"
                )}
                style={{ backgroundColor: toy.tintHex }}
              >
                {v.kind === "sketch" ? (
                  <span className="grid h-full w-full place-items-center">
                    <span className="flex flex-col items-center gap-0.5 font-display text-[0.7rem] font-extrabold">
                      <Box className="h-5 w-5" />
                      3D
                    </span>
                  </span>
                ) : (
                  <Image
                    src={toy.image}
                    alt=""
                    fill
                    sizes="96px"
                    className="pointer-events-none object-cover mix-blend-multiply"
                    style={{
                      transform:
                        v.kind === "close"
                          ? closeUpTransform(v.x, v.y, CLOSE_ZOOM)
                          : fitTransform(toy.focus),
                    }}
                  />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
