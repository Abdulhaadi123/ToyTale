"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  REST,
  ZOOM_DOUBLE,
  ZOOM_MAX,
  clampView,
  pinch,
  stepDown,
  stepUp,
  viewTransform,
  wheelFactor,
  zoomAbout,
  zoomLabel,
  panBy,
  type ZoomView,
} from "@/lib/zoom";

/** What the picture frame can be told to do besides zooming. */
export interface ZoomOptions {
  /** "pinch": ctrl + wheel and a trackpad pinch zoom (the page keeps scrolling with the plain wheel). "always": the plain wheel zooms too (the full-screen view). */
  wheel?: "pinch" | "always";
  /** a quick swipe sideways on a touch screen while not zoomed (the gallery moves to the next or previous view) */
  onSwipe?: (direction: 1 | -1) => void;
}

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const TAP_GAP = 320;
const TAP_NEAR = 30;
const DRAG_START = 3;

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The zoom state of one picture frame. It lives outside React on purpose: a pinch or a wheel changes it dozens of
 * times a second, and each change only has to move the picture (one style write), not render anything. The parts of
 * the page that care (the buttons, the sharpness of the picture) listen with `useZoomValue`.
 */
export function createZoomEngine() {
  let view: ZoomView = REST;
  let message = "";
  const listeners = new Set<() => void>();
  let container: HTMLElement | null = null;
  let layer: HTMLElement | null = null;
  let options: ZoomOptions = {};
  let clearWill = 0;

  const emit = () => listeners.forEach((l) => l());

  const size = () => ({ w: container?.clientWidth || 1, h: container?.clientHeight || 1 });

  /** A point on the screen as a point of the frame (the frame can be scaled by an animation around it). */
  const local = (clientX: number, clientY: number) => {
    if (!container) return { x: 0, y: 0 };
    const r = container.getBoundingClientRect();
    const k = r.width ? container.clientWidth / r.width : 1;
    return { x: (clientX - r.left) * k, y: (clientY - r.top) * k };
  };

  const write = (ms: number) => {
    if (!layer) return;
    layer.style.transition = ms > 0 && !reducedMotion() ? `transform ${ms}ms ${EASE}` : "none";
    layer.style.transform = viewTransform(view);
  };

  const flagMotion = () => {
    if (!layer) return;
    layer.style.willChange = "transform";
    window.clearTimeout(clearWill);
    clearWill = window.setTimeout(() => {
      if (layer) layer.style.willChange = "";
    }, 400);
  };

  const set = (next: ZoomView, ms = 0) => {
    const { w, h } = size();
    view = clampView(next, w, h);
    write(ms);
    emit();
  };

  const say = () => {
    message = view.s <= 1 ? "Zoom reset, showing the whole picture" : `Zoom ${zoomLabel(view.s)}`;
    emit();
  };

  const centre = () => {
    const { w, h } = size();
    return { x: w / 2, y: h / 2 };
  };

  const api = {
    subscribe(cb: () => void): () => void {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    /** how much the picture is zoomed (1 = the whole picture) */
    scale: (): number => view.s,
    /** the zoom rounded for display, so a gesture does not re-render on every tiny change */
    level: (): number => Math.round(view.s * 20) / 20,
    zoomed: (): boolean => view.s > 1.001,
    /** 1, 2 or 3: how sharp a picture to ask for (the closer in, the more pixels it needs) */
    bucket: (): number => (view.s > 2.5 ? 3 : view.s > 1.25 ? 2 : 1),
    message: (): string => message,
    canZoomIn: (): boolean => view.s < ZOOM_MAX - 0.001,

    zoomIn(): void {
      const c = centre();
      const { w, h } = size();
      set(zoomAbout(view, stepUp(view.s), c.x, c.y, w, h), 260);
      say();
    },
    zoomOut(): void {
      const c = centre();
      const { w, h } = size();
      set(zoomAbout(view, stepDown(view.s), c.x, c.y, w, h), 260);
      say();
    },
    reset(announce = true): void {
      if (view.s <= 1 && view.x === 0 && view.y === 0) return;
      set(REST, 260);
      if (announce) say();
    },
    /** Zoom in a step on a point, or back out if already close (what a double click or double tap does). */
    toggleAt(clientX: number, clientY: number): void {
      if (view.s > 1.05) {
        api.reset();
        return;
      }
      const p = local(clientX, clientY);
      const { w, h } = size();
      set(zoomAbout(view, ZOOM_DOUBLE, p.x, p.y, w, h), 260);
      say();
    },
    /** Move the picture around by arrow keys (a few pixels per press, nothing when it is not zoomed). */
    nudge(dx: number, dy: number): boolean {
      if (view.s <= 1.001) return false;
      const { w, h } = size();
      set(panBy(view, dx, dy, w, h), 120);
      return true;
    },

    /** Attach to the frame and its moving layer; returns the clean-up. */
    mount(frame: HTMLElement, moving: HTMLElement | null, getOptions: () => ZoomOptions): () => void {
      container = frame;
      layer = moving;
      options = getOptions();
      write(0);

      const pointers = new Map<number, { x: number; y: number; type: string }>();
      let panFrom: { id: number; x: number; y: number; view: ZoomView; dragging: boolean } | null = null;
      let pinching: { view: ZoomView; mid: { x: number; y: number }; dist: number } | null = null;
      let swipe: { x: number; y: number; ok: boolean } | null = null;
      let lastTap: { t: number; x: number; y: number } | null = null;
      let tapStart: { x: number; y: number; moved: boolean } | null = null;
      let lastTouchUp = -1e9;

      const inUi = (t: EventTarget | null) => t instanceof Element && !!t.closest("[data-zoom-ui]");
      const twoFingers = () => {
        const [a, b] = Array.from(pointers.values());
        return { mid: local((a.x + b.x) / 2, (a.y + b.y) / 2), dist: Math.hypot(a.x - b.x, a.y - b.y) };
      };

      const onWheel = (e: WheelEvent) => {
        options = getOptions();
        if (inUi(e.target)) return;
        const pinchLike = e.ctrlKey || e.metaKey;
        if (!pinchLike && options.wheel !== "always") return;
        e.preventDefault();
        const f = wheelFactor(e.deltaY, e.deltaMode);
        if (f === 1) return;
        const p = local(e.clientX, e.clientY);
        const { w, h } = size();
        const notch = f === 1.25 || f === 0.8;
        flagMotion();
        set(zoomAbout(view, view.s * f, p.x, p.y, w, h), notch ? 140 : 0);
      };

      const onDown = (e: PointerEvent) => {
        if (inUi(e.target)) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        options = getOptions();
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
        if (pointers.size === 2) {
          // the second finger: from now on it is a pinch, not a swipe or a drag
          swipe = null;
          panFrom = null;
          tapStart = null;
          lastTap = null;
          const t = twoFingers();
          pinching = { view, mid: t.mid, dist: t.dist };
          flagMotion();
          return;
        }
        if (pointers.size > 2) return;
        const p = { x: e.clientX, y: e.clientY };
        tapStart = e.pointerType === "touch" ? { ...p, moved: false } : null;
        swipe = e.pointerType === "touch" && view.s <= 1.001 && options.onSwipe ? { ...p, ok: true } : null;
        if (view.s > 1.001) panFrom = { id: e.pointerId, ...p, view, dragging: false };
      };

      const onMove = (e: PointerEvent) => {
        const known = pointers.get(e.pointerId);
        if (!known) return;
        known.x = e.clientX;
        known.y = e.clientY;
        if (tapStart && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 10) tapStart.moved = true;
        if (pinching && pointers.size === 2) {
          const now = twoFingers();
          const { w, h } = size();
          view = pinch(pinching.view, pinching.mid, pinching.dist, now.mid, now.dist, w, h);
          write(0);
          emit();
          return;
        }
        if (panFrom && panFrom.id === e.pointerId) {
          const dx = e.clientX - panFrom.x;
          const dy = e.clientY - panFrom.y;
          if (!panFrom.dragging && Math.hypot(dx, dy) < DRAG_START) return;
          if (!panFrom.dragging) {
            panFrom.dragging = true;
            frame.dataset.panning = "";
            flagMotion();
            try {
              frame.setPointerCapture(e.pointerId);
            } catch {
              /* the pointer is already gone */
            }
          }
          const rect = frame.getBoundingClientRect();
          const k = rect.width ? frame.clientWidth / rect.width : 1;
          const { w, h } = size();
          view = clampView({ s: panFrom.view.s, x: panFrom.view.x + dx * k, y: panFrom.view.y + dy * k }, w, h);
          write(0);
          emit();
        }
      };

      const onUp = (e: PointerEvent) => {
        const known = pointers.get(e.pointerId);
        if (!known) return;
        pointers.delete(e.pointerId);
        if (pinching) {
          if (pointers.size < 2) {
            pinching = null;
            // fingers that end almost at "the whole picture" settle exactly on it
            if (view.s < 1.06) set(REST, 200);
            // a finger that stays down carries on moving the picture
            const left = Array.from(pointers.entries())[0];
            if (left && view.s > 1.001) panFrom = { id: left[0], x: left[1].x, y: left[1].y, view, dragging: true };
            else panFrom = null;
            swipe = null;
            tapStart = null;
            if (pointers.size === 0) delete frame.dataset.panning;
            say();
          }
          return;
        }

        const wasDragging = !!panFrom?.dragging;
        if (panFrom && panFrom.id === e.pointerId) {
          panFrom = null;
          delete frame.dataset.panning;
        }

        // a quick swipe sideways (only when the picture is not zoomed, and not while it is being carried to the cart)
        if (swipe && e.type === "pointerup" && !document.body.classList.contains("is-dragging")) {
          const dx = e.clientX - swipe.x;
          if (Math.abs(dx) > 48 && Math.abs(e.clientY - swipe.y) < 40) options.onSwipe?.(dx < 0 ? 1 : -1);
        }
        swipe = null;

        if (known.type === "touch" && e.type === "pointerup") lastTouchUp = performance.now();

        // two quick taps zoom in on that spot (or back out)
        if (known.type === "touch" && e.type === "pointerup" && tapStart && !tapStart.moved && !wasDragging) {
          const now = performance.now();
          if (lastTap && now - lastTap.t < TAP_GAP && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < TAP_NEAR) {
            lastTap = null;
            api.toggleAt(e.clientX, e.clientY);
          } else {
            lastTap = { t: now, x: e.clientX, y: e.clientY };
          }
        } else {
          lastTap = null;
        }
        tapStart = null;
      };

      const onCancel = (e: PointerEvent) => {
        swipe = null;
        tapStart = null;
        onUp(e);
      };

      const onDouble = (e: MouseEvent) => {
        if (inUi(e.target)) return;
        // touch screens are handled by the two quick taps above (some browsers also send a double click after them)
        if (performance.now() - lastTouchUp < 700) return;
        api.toggleAt(e.clientX, e.clientY);
      };

      // while two fingers are down the browser must not scroll the page or zoom the whole site
      const onTouchMove = (e: TouchEvent) => {
        if (e.touches.length >= 2 && !inUi(e.target) && e.cancelable) e.preventDefault();
      };

      frame.addEventListener("wheel", onWheel, { passive: false });
      frame.addEventListener("pointerdown", onDown);
      frame.addEventListener("pointermove", onMove);
      frame.addEventListener("pointerup", onUp);
      frame.addEventListener("pointercancel", onCancel);
      frame.addEventListener("dblclick", onDouble);
      frame.addEventListener("touchmove", onTouchMove, { passive: false });
      return () => {
        frame.removeEventListener("wheel", onWheel);
        frame.removeEventListener("pointerdown", onDown);
        frame.removeEventListener("pointermove", onMove);
        frame.removeEventListener("pointerup", onUp);
        frame.removeEventListener("pointercancel", onCancel);
        frame.removeEventListener("dblclick", onDouble);
        frame.removeEventListener("touchmove", onTouchMove);
        delete frame.dataset.panning;
        window.clearTimeout(clearWill);
        container = null;
        layer = null;
      };
    },
  };
  return api;
}

export type ZoomEngine = ReturnType<typeof createZoomEngine>;

/**
 * Makes a picture frame zoomable. Put `frameRef` on the frame (the thing that clips) and `layerRef` on the one
 * element inside it that holds the picture; the hook moves that element, nothing else.
 */
export function useZoomPan(options: ZoomOptions = {}) {
  const [engine] = useState(createZoomEngine);
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    return engine.mount(frame, layerRef.current, () => optionsRef.current);
  }, [engine]);
  return { engine, frameRef, layerRef };
}

/** Read one value of the zoom (the rounded level, whether it is zoomed, ...) and re-render only when that value changes. */
export function useZoomValue<T extends number | boolean | string>(engine: ZoomEngine, pick: (e: ZoomEngine) => T): T {
  return useSyncExternalStore(
    engine.subscribe,
    () => pick(engine),
    () => pick(engine)
  );
}
