"use client";

import { Maximize2, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { ZOOM_MIN, zoomLabel } from "@/lib/zoom";
import { useZoomValue, type ZoomEngine } from "@/hooks/useZoomPan";

const BUTTON =
  "grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors hover:bg-ink hover:text-bone focus-visible:bg-ink focus-visible:text-bone disabled:pointer-events-none disabled:opacity-35";

/**
 * The zoom buttons that sit on a product picture: smaller (-), the zoom now (press it to go back to the whole
 * picture), bigger (+) and, where it makes sense, "open full screen". Everything else about zooming (the wheel,
 * pinching, double tap, dragging, the keyboard) works without them; the buttons are for people who want to see it.
 */
export function ZoomControls({
  engine,
  onExpand,
  className,
}: {
  engine: ZoomEngine;
  /** shows a full-screen button when given */
  onExpand?: () => void;
  className?: string;
}) {
  const level = useZoomValue(engine, (e) => e.level());
  const canIn = useZoomValue(engine, (e) => e.canZoomIn());
  const message = useZoomValue(engine, (e) => e.message());
  const atRest = level <= ZOOM_MIN;
  const label = zoomLabel(level);

  return (
    // data-zoom-ui keeps these buttons out of the picture's own gestures (double click, drag, swipe)
    <div
      data-zoom-ui
      // an empty cursor label: the buttons keep the normal "link" cursor instead of the picture's "Drag to move"
      data-cursor=""
      role="group"
      aria-label="Zoom the picture"
      className={cn("absolute bottom-3 left-3 z-10 flex items-center gap-0.5 rounded-full bg-bone/90 p-1 text-ink shadow-paper ring-1 ring-ink/10 backdrop-blur", className)}
    >
      <button type="button" onClick={() => engine.zoomOut()} disabled={atRest} aria-label="Zoom out" className={BUTTON}>
        <Minus className="h-[1.1rem] w-[1.1rem]" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => engine.reset()}
        disabled={atRest}
        aria-label={atRest ? "Zoom: whole picture" : `Zoom ${label}. Show the whole picture`}
        className="grid h-10 min-w-[3.1rem] place-items-center rounded-full px-1.5 font-display text-[0.8rem] font-extrabold tabular-nums transition-colors hover:bg-ink hover:text-bone focus-visible:bg-ink focus-visible:text-bone disabled:pointer-events-none disabled:opacity-100"
      >
        {label}
      </button>
      <button type="button" onClick={() => engine.zoomIn()} disabled={!canIn} aria-label="Zoom in" className={BUTTON}>
        <Plus className="h-[1.1rem] w-[1.1rem]" aria-hidden />
      </button>
      {onExpand && (
        <button type="button" onClick={onExpand} aria-label="Open the picture full screen" className={cn(BUTTON, "ml-0.5 bg-ink/8")}>
          <Maximize2 className="h-[1.05rem] w-[1.05rem]" aria-hidden />
        </button>
      )}
      <span role="status" className="sr-only">
        {message}
      </span>
    </div>
  );
}
