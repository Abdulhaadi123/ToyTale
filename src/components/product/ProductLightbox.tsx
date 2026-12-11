"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { X } from "lucide-react";
import type { ProductSummary } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { trapFocus } from "@/lib/focus";
import { useFinePointer } from "@/hooks/useMediaQuery";
import { useZoomPan, useZoomValue } from "@/hooks/useZoomPan";
import { ProductArt, type Palette } from "./art";
import { ZoomControls } from "./ZoomControls";

/**
 * The picture, full screen: the whole uncropped photo (or drawing) on the shop's colour, big, with the same zoom
 * as on the page, and the plain mouse wheel zooms too because nothing else here scrolls.
 *
 * It is drawn on the page's body, not where the gallery is, because Quick Look moves and scales its panel and a
 * transformed parent would turn "fixed to the screen" into "fixed to the panel".
 */
export default function ProductLightbox({ product, palette, onClose }: { product: ProductSummary; palette?: Palette; onClose: () => void }) {
  const fine = useFinePointer();
  const { engine, frameRef, layerRef } = useZoomPan({ wheel: "always" });
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeNow = useRef(onClose);
  useEffect(() => {
    closeNow.current = onClose;
  });
  const zoomed = useZoomValue(engine, (e) => e.zoomed());
  const bucket = useZoomValue(engine, (e) => e.bucket());
  const m = product.media;

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lockScroll();
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      // this is the only thing on screen that listens: Quick Look and the gallery behind it must not also react
      e.stopPropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        closeNow.current();
      } else if (e.key === "Tab" && rootRef.current) {
        trapFocus(e, rootRef.current);
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        engine.zoomIn();
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        engine.zoomOut();
      } else if (e.key === "0") {
        e.preventDefault();
        engine.reset();
      } else if (e.key.startsWith("Arrow") && engine.zoomed()) {
        e.preventDefault();
        engine.nudge(e.key === "ArrowLeft" ? 80 : e.key === "ArrowRight" ? -80 : 0, e.key === "ArrowUp" ? 80 : e.key === "ArrowDown" ? -80 : 0);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      unlockScroll();
      opener?.focus?.({ preventScroll: true });
    };
  }, [engine]);

  const size = "min(94vw, calc(100svh - 9.5rem))";
  const sizes = `(min-width: 1024px) ${Math.round(50 * bucket)}rem, ${94 * bucket}vw`;

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name}: picture, full screen`}
      className="fixed inset-0 z-[94] flex flex-col items-center justify-center gap-3 bg-ink-deep/85 px-3 backdrop-blur-[3px]"
      // a click or tap on the dark part closes it; nothing in here may reach Quick Look or the page underneath
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex h-12 items-center justify-between gap-4" style={{ width: size }}>
        <p className="min-w-0 truncate font-display text-[1.02rem] font-extrabold text-bone">{product.name}</p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close the full screen picture"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-bone text-ink shadow-paper transition-transform hover:scale-105"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div
        ref={frameRef}
        data-zoomed={zoomed ? "" : undefined}
        data-cursor={zoomed ? "Drag to move" : fine ? "Scroll to zoom" : undefined}
        className="zoom-frame relative isolate aspect-square select-none overflow-hidden rounded-[1.75rem] shadow-lift ring-1 ring-bone/10"
        style={{ width: size, backgroundColor: product.tint }}
      >
        {m.kind === "photo" ? (
          <div className="absolute inset-0 mix-blend-multiply">
            <div ref={layerRef} className="absolute inset-0 origin-top-left">
              <Image src={m.src} alt={product.name} fill sizes={sizes} loading="eager" unoptimized={m.svg} draggable={false} className="pointer-events-none object-contain" />
            </div>
          </div>
        ) : (
          <div ref={layerRef} className="absolute inset-0 origin-top-left">
            <div className="h-full w-full p-[6%]">
              <ProductArt art={m.art} palette={palette ?? m.palette} label={m.label} title={product.name} />
            </div>
          </div>
        )}
        <ZoomControls engine={engine} />
      </div>

      <p className={cn("h-6 text-center text-[0.86rem] font-semibold text-bone/75")}>
        {fine ? "Scroll to zoom, drag to move, double-click to zoom in. Esc closes." : "Pinch to zoom, drag to move, double-tap to zoom in."}
      </p>
    </div>,
    document.body
  );
}
