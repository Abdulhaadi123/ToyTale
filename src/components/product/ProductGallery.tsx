"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Box, ChevronLeft, ChevronRight } from "lucide-react";
import type { ToyProduct } from "@/data/toys";
import type { ProductSummary } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { closeUpTransform, fitTransform } from "@/lib/product";
import { useInView } from "@/hooks/useInView";
import { useFinePointer } from "@/hooks/useMediaQuery";
import { useWebGLSupport } from "@/hooks/useWebGL";
import { useZoomPan, useZoomValue } from "@/hooks/useZoomPan";
import { Boundary3D } from "@/components/three/Boundary3D";
import { DraggableProduct } from "@/components/cart/DraggableProduct";
import { ProductArt, type Palette } from "./art";
import { ProductMedia } from "./ProductMedia";
import { StageShape } from "./StageShape";
import { ZoomControls } from "./ZoomControls";

const ToyViewer = dynamic(() => import("@/components/three/ToyViewer"), { ssr: false });
// only loaded when someone opens the picture full screen
const ProductLightbox = dynamic(() => import("./ProductLightbox"), { ssr: false });

type View =
  | { id: string; kind: "main"; label: string; note: string }
  | { id: string; kind: "close"; label: string; note: string; x: number; y: number }
  | { id: string; kind: "variant"; label: string; note: string; palette: Palette }
  | { id: "sketch"; kind: "sketch"; label: string; note: string };

const CLOSE_ZOOM = 1.85;
const CAMERA = "transform 900ms cubic-bezier(0.16, 1, 0.3, 1)";

interface ProductGalleryProps {
  product: ProductSummary;
  /** the story data (hotspots, 3D sketch) for the six story toys */
  story?: ToyProduct;
  /** the chosen variant, so the illustration follows the colour */
  variantId?: string;
  /** "page" binds arrow keys and is sized for the product page; "modal" lives inside Quick Look */
  variant?: "page" | "modal";
  /** whether the picture can be dragged onto the cart chest */
  draggable?: boolean;
  className?: string;
}

/**
 * One stage, many ways to look: the product, a close-up of what is worth noticing,
 * each colour option and (for the story toys, where the browser allows) a 3D sketch
 * you can pull apart. Moving between views is a smooth camera move, never a hard cut.
 */
export function ProductGallery({ product, story, variantId, variant = "page", draggable = true, className }: ProductGalleryProps) {
  const webgl = useWebGLSupport();
  const fine = useFinePointer();
  const explode = useRef(0);
  const [index, setIndex] = useState(0);
  const [amount, setAmount] = useState(0);
  const [full, setFull] = useState(false);

  const m = product.media;
  const chosen = product.variants?.options.find((o) => o.id === variantId);
  const palette: Palette | undefined = m.kind === "art" ? (chosen?.palette ?? m.palette) : undefined;

  const views = useMemo<View[]>(() => {
    const list: View[] = [
      {
        id: "main",
        kind: "main",
        label: m.kind === "photo" ? "The toy" : "The product",
        note: draggable ? "Pick it up: drag the picture onto the cart chest." : "Step through the close-ups and colours.",
      },
    ];
    if (story) {
      story.hotspots.forEach((h, i) => list.push({ id: `close-${i}`, kind: "close", label: h.label, note: h.note, x: h.x, y: h.y }));
    } else if (m.kind === "photo") {
      list.push(
        { id: "close-0", kind: "close", label: "Up close", note: "A closer look at the finish and the shapes.", x: 36, y: 58 },
        { id: "close-1", kind: "close", label: "Another angle", note: "The other side of the toy, a little closer.", x: 66, y: 50 }
      );
    } else {
      list.push(
        { id: "close-0", kind: "close", label: "Up close", note: "A closer look at the main details.", x: 62, y: 58 },
        { id: "close-1", kind: "close", label: "Another look", note: "The other side, a little closer.", x: 38, y: 44 }
      );
    }
    if (m.kind === "art" && product.variants) {
      for (const o of product.variants.options) {
        if (o.palette && o.id !== variantId) list.push({ id: `variant-${o.id}`, kind: "variant", label: o.label, note: `Also available in ${o.label.toLowerCase()}.`, palette: o.palette });
      }
    }
    if (story && webgl) {
      list.push({ id: "sketch", kind: "sketch", label: "3D sketch", note: "A storybook drawing of the idea, not the real toy. Drag it round, then pull it apart." });
    }
    return list;
  }, [m.kind, product.variants, story, webgl, draggable, variantId]);

  const current = Math.min(index, views.length - 1);
  const view = views[current];
  const go = (to: number) => setIndex((to + views.length) % views.length);

  // zoom in and out, and move around a zoomed picture (a swipe on a touch screen steps through the views while not zoomed)
  const { engine, frameRef: stageRef, layerRef } = useZoomPan({ onSwipe: (direction) => go(current + direction) });
  const inView = useInView(stageRef, "100px");
  const zoomed = useZoomValue(engine, (e) => e.zoomed());
  const bucket = useZoomValue(engine, (e) => e.bucket());
  // a new view starts from the whole picture again
  useEffect(() => {
    engine.reset(false);
  }, [engine, view.id]);

  const transform =
    view.kind === "close"
      ? closeUpTransform(view.x, view.y, CLOSE_ZOOM)
      : m.kind === "photo"
        ? fitTransform(m.focus)
        : "none";
  const stagePalette = view.kind === "variant" ? view.palette : palette;
  const showShape = view.kind === "main" || view.kind === "variant";
  // closer in needs a sharper picture: ask for more pixels as the zoom grows
  const sizes = `(min-width: 1024px) ${40 * bucket}rem, ${(variant === "modal" ? 90 : 92) * bucket}vw`;
  const canZoom = view.kind !== "sketch";

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    if (canZoom && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        engine.zoomIn();
        return;
      }
      if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        engine.zoomOut();
        return;
      }
      if (e.key === "0") {
        e.preventDefault();
        engine.reset();
        return;
      }
      // a zoomed picture is moved with the arrow keys; they step through the views again at the whole picture
      if (e.key.startsWith("Arrow") && engine.nudge(e.key === "ArrowLeft" ? 80 : e.key === "ArrowRight" ? -80 : 0, e.key === "ArrowUp" ? 80 : e.key === "ArrowDown" ? -80 : 0)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
    }
    if (variant !== "page") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(current + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(current - 1);
    }
  };

  const stage =
    m.kind === "photo" ? (
      <div className="absolute inset-0 mix-blend-multiply" style={{ opacity: view.kind === "sketch" ? 0 : 1, transition: "opacity 400ms ease" }}>
        {/* the zoom layer sits inside the blending wrapper so the picture still melts into the colour behind it */}
        <div ref={layerRef} className="absolute inset-0 origin-top-left">
          <Image
            src={m.src}
            alt={`${product.name}${view.kind === "close" ? `. Close-up: ${view.label}` : ""}`}
            fill
            sizes={sizes}
            loading="eager"
            fetchPriority={variant === "page" ? "high" : "auto"}
            unoptimized={m.svg}
            draggable={false}
            className="pointer-events-none object-cover"
            style={{ transform, transition: CAMERA }}
          />
        </div>
      </div>
    ) : (
      <div ref={layerRef} className="absolute inset-0 origin-top-left">
        <div className="absolute inset-0 p-[8%]" style={{ opacity: view.kind === "sketch" ? 0 : 1, transition: "opacity 400ms ease" }}>
          <div className="h-full w-full" style={{ transform, transition: CAMERA }}>
            <ProductArt
              art={m.art}
              palette={stagePalette ?? m.palette}
              label={m.label}
              title={`${product.name}${view.kind === "close" ? `. Close-up: ${view.label}` : ""}`}
            />
          </div>
        </div>
      </div>
    );

  return (
    <div
      className={cn("w-full", className)}
      role="group"
      aria-roledescription="gallery"
      aria-label={`${product.name}: pictures`}
      onKeyDown={onKeyDown}
    >
      <div
        ref={stageRef}
        className={cn("gallery-stage relative isolate aspect-square overflow-hidden rounded-[2rem] shadow-paper ring-1 ring-ink/5", variant === "modal" && "gallery-stage-modal")}
        style={{ backgroundColor: product.tint }}
        data-zoomed={zoomed ? "" : undefined}
        data-cursor={zoomed ? "Drag to move" : undefined}
      >
        <StageShape shape={product.shape} tint={product.tint} className={showShape ? "opacity-100" : "opacity-0"} />

        {draggable ? (
          <DraggableProduct product={product} label="Drag me" disabled={view.kind !== "main" || zoomed} className="absolute inset-0">
            {stage}
          </DraggableProduct>
        ) : (
          stage
        )}

        {canZoom && <ZoomControls engine={engine} onExpand={() => setFull(true)} />}

        {view.kind === "sketch" && webgl && story && (
          <div className="fade-up absolute inset-0" data-cursor={fine ? "Turn" : undefined}>
            <Boundary3D
              fallback={<div className="grid h-full place-items-center p-8 text-center text-ink-soft">The 3D sketch couldn&rsquo;t start on this device. The photo shows the real toy.</div>}
            >
              <ToyViewer active={inView} variant={story.variant} explode={explode} accent={story.accentHex} interactive={fine} eventSource={stageRef} />
            </Boundary3D>
          </div>
        )}
      </div>

      {full && <ProductLightbox product={product} palette={stagePalette} onClose={() => setFull(false)} />}

      <div className={cn("flex items-start justify-between gap-6", variant === "modal" ? "mt-5" : "mt-6")}>
        <div className={cn("min-w-0 flex-1", variant === "modal" ? "min-h-[4.25rem]" : "min-h-[4.5rem]")} aria-live="polite">
          <p key={view.id} className="fade-up font-display text-[1.05rem] font-extrabold leading-tight">
            {view.label}
          </p>
          <p key={`${view.id}-note`} className="fade-up mt-1.5 max-w-[52ch] text-[0.92rem] leading-relaxed text-ink-soft">
            {view.note}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" onClick={() => go(current - 1)} aria-label="Previous view" className="grid h-10 w-10 place-items-center rounded-full bg-ink/8 transition-colors hover:bg-ink hover:text-bone">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="eyebrow w-12 text-center tabular-nums text-ink-soft">
            {current + 1} / {views.length}
          </span>
          <button type="button" onClick={() => go(current + 1)} aria-label="Next view" className="grid h-10 w-10 place-items-center rounded-full bg-ink/8 transition-colors hover:bg-ink hover:text-bone">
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
                style={{ backgroundColor: product.tint }}
              >
                {v.kind === "sketch" ? (
                  <span className="grid h-full w-full place-items-center">
                    <span className="flex flex-col items-center gap-0.5 font-display text-[0.7rem] font-extrabold">
                      <Box className="h-5 w-5" />
                      3D
                    </span>
                  </span>
                ) : (
                  <ProductMedia
                    product={product}
                    sizes="96px"
                    plain
                    alt=""
                    className="!absolute inset-0 h-full w-full"
                    palette={v.kind === "variant" ? v.palette : palette}
                    closeUp={v.kind === "close" ? { x: v.x, y: v.y, zoom: CLOSE_ZOOM } : undefined}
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
