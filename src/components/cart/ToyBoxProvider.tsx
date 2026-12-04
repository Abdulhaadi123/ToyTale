"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import confetti from "canvas-confetti";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useSpring,
} from "framer-motion";
import type { ProductSummary } from "@/data/catalog";
import { SHAPE_CLASS } from "@/lib/shapes";
import { playToyBoxDropSound, playWoodTapSound } from "@/lib/audio";
import { useCartStore } from "@/store/useCartStore";
import { useUIStore } from "@/store/useUIStore";
import { ProductThumb } from "@/components/product/ProductThumb";

/* -------------------------------------------------------------------------- */
/*  Contexts: stable actions vs. fast-changing drag state (kept separate so    */
/*  the hundreds of draggable cards never re-render while you drag).           */
/* -------------------------------------------------------------------------- */

interface DragActions {
  registerDropZone: (id: string, el: HTMLElement | null) => void;
  beginDrag: (
    toy: ProductSummary,
    e: ReactPointerEvent<HTMLElement>,
    source?: HTMLElement | null
  ) => void;
  quickAdd: (
    toy: ProductSummary,
    from?: HTMLElement | null,
    opts?: { variantId?: string; quantity?: number }
  ) => void;
}

interface DragState {
  dragging: ProductSummary | null;
  overZone: string | null;
}

const ActionsContext = createContext<DragActions | null>(null);
const StateContext = createContext<DragState>({ dragging: null, overZone: null });

export const useDragActions = (): DragActions => {
  const ctx = useContext(ActionsContext);
  if (!ctx) throw new Error("useDragActions must be used inside ToyBoxProvider");
  return ctx;
};
export const useDragState = (): DragState => useContext(StateContext);

/* -------------------------------------------------------------------------- */

interface Pending {
  toy: ProductSummary;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  lastX: number;
  active: boolean;
  source: HTMLElement | null;
  holdTimer: number | null;
  tiltTimer: number | null;
}

interface Ghost {
  toy: ProductSummary;
  phase: "drag" | "drop" | "back";
}

interface Flight {
  key: number;
  toy: ProductSummary;
  opts?: { variantId?: string; quantity?: number };
  from: { x: number; y: number; size: number };
  to: { x: number; y: number };
}

const GHOST = 148;
const CONFETTI_COLORS = ["#c8553d", "#e3a53b", "#8aab94", "#5a8cb3", "#f1c1b0"];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function ToyBoxProvider({ children }: { children: ReactNode }) {
  const zones = useRef(new Map<string, HTMLElement>());
  const pending = useRef<Pending | null>(null);
  const overZoneRef = useRef<string | null>(null);
  const flightKey = useRef(0);

  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [overZone, setOverZone] = useState<string | null>(null);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [announcement, setAnnouncement] = useState("");

  const gx = useMotionValue(-999);
  const gy = useMotionValue(-999);
  const tiltTarget = useMotionValue(0);
  const tilt = useSpring(tiltTarget, { stiffness: 320, damping: 16 });

  const registerDropZone = useCallback((id: string, el: HTMLElement | null) => {
    if (el) zones.current.set(id, el);
    else zones.current.delete(id);
  }, []);

  const hitTest = useCallback((x: number, y: number): string | null => {
    for (const [id, el] of zones.current) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const pad = id === "dock" ? 96 : 20;
      if (
        x >= r.left - pad &&
        x <= r.right + pad &&
        y >= r.top - pad &&
        y <= r.bottom + pad
      ) {
        return id;
      }
    }
    return null;
  }, []);

  const zoneCenter = useCallback((id: string | null) => {
    const el = id ? zones.current.get(id) : (zones.current.get("dock") ?? null);
    if (el) {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    return { x: window.innerWidth / 2, y: window.innerHeight - 56 };
  }, []);

  /** Add to the cart and celebrate. Returns false when the product could not be added. */
  const commit = useCallback(
    (toy: ProductSummary, at: { x: number; y: number }, opts?: { variantId?: string; quantity?: number }) => {
      const store = useCartStore.getState();
      const result = store.addItem(toy.id, opts);
      if (!result.ok) {
        useUIStore
          .getState()
          .pushToast(result.reason === "sold-out" ? `${toy.name} is sold out right now.` : "That product is not available.", { tone: "error" });
        return false;
      }
      if (result.capped) {
        useUIStore.getState().pushToast(`That is all we have of ${toy.name} for one order.`, { tone: "info" });
      }
      playToyBoxDropSound(store.soundEnabled);
      setAnnouncement(`${toy.name} was added to your cart.`);
      confetti({
        particleCount: 46,
        spread: 78,
        startVelocity: 30,
        scalar: 0.9,
        gravity: 1.1,
        ticks: 150,
        origin: {
          x: clamp(at.x / window.innerWidth, 0.05, 0.95),
          y: clamp(at.y / window.innerHeight, 0.1, 0.95),
        },
        colors: [toy.accent, ...CONFETTI_COLORS],
        shapes: ["circle", "square"],
        disableForReducedMotion: true,
        zIndex: 130,
      });
      return true;
    },
    []
  );

  /* ---------------------------- drag lifecycle ---------------------------- */

  const preventTouchScroll = useCallback((e: TouchEvent) => {
    if (pending.current?.active && e.cancelable) e.preventDefault();
  }, []);

  const swallowNextClick = useCallback(() => {
    const handler = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("click", handler, { capture: true, once: true });
    window.setTimeout(
      () => window.removeEventListener("click", handler, { capture: true }),
      350
    );
  }, []);

  const teardown = useCallback(
    (
      onMove: (e: PointerEvent) => void,
      onUp: (e: PointerEvent) => void,
      onCancel: (e: PointerEvent) => void
    ) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("touchmove", preventTouchScroll);
      document.body.classList.remove("is-dragging");
      const p = pending.current;
      if (p?.holdTimer) window.clearTimeout(p.holdTimer);
      if (p?.tiltTimer) window.clearTimeout(p.tiltTimer);
    },
    [preventTouchScroll]
  );

  const beginDrag = useCallback<DragActions["beginDrag"]>(
    (toy, e, source) => {
      if (pending.current) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      const p: Pending = {
        toy,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        active: false,
        source: source ?? null,
        holdTimer: null,
        tiltTimer: null,
      };
      pending.current = p;

      const activate = (x: number, y: number) => {
        if (!pending.current || pending.current.active) return;
        p.active = true;
        document.body.classList.add("is-dragging");
        gx.set(x - GHOST / 2);
        gy.set(y - GHOST / 2);
        tiltTarget.set(0);
        setGhost({ toy, phase: "drag" });
        playWoodTapSound(useCartStore.getState().soundEnabled);
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate?.(8);
        }
        window.addEventListener("touchmove", preventTouchScroll, { passive: false });
      };

      const finish = () => {
        teardown(onMove, onUp, onCancel);
        pending.current = null;
        overZoneRef.current = null;
        setOverZone(null);
      };

      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== p.pointerId) return;
        const dist = Math.hypot(ev.clientX - p.startX, ev.clientY - p.startY);
        if (!p.active) {
          if (p.pointerType === "touch") {
            // moving before the long-press fires means "scroll", not "drag"
            if (dist > 10) finish();
          } else if (dist > 6) {
            activate(ev.clientX, ev.clientY);
          }
          return;
        }
        gx.set(ev.clientX - GHOST / 2);
        gy.set(ev.clientY - GHOST / 2);
        tiltTarget.set(clamp((ev.clientX - p.lastX) * 1.4, -20, 20));
        p.lastX = ev.clientX;
        if (p.tiltTimer) window.clearTimeout(p.tiltTimer);
        p.tiltTimer = window.setTimeout(() => tiltTarget.set(0), 90);

        const zone = hitTest(ev.clientX, ev.clientY);
        if (zone !== overZoneRef.current) {
          overZoneRef.current = zone;
          setOverZone(zone);
        }
      };

      const onUp = (ev: PointerEvent) => {
        if (ev.pointerId !== p.pointerId) return;
        const wasActive = p.active;
        const zone = wasActive ? hitTest(ev.clientX, ev.clientY) : null;
        finish();
        if (!wasActive) return;
        swallowNextClick();

        if (zone) {
          const c = zoneCenter(zone);
          setGhost({ toy, phase: "drop" });
          animate(gx, c.x - GHOST / 2, { duration: 0.32, ease: [0.5, 0, 0.2, 1] });
          animate(gy, c.y - GHOST / 2, { duration: 0.32, ease: [0.5, 0, 0.2, 1] });
          window.setTimeout(() => {
            commit(toy, c);
            setGhost(null);
          }, 300);
        } else {
          const src = p.source?.getBoundingClientRect();
          setGhost({ toy, phase: "back" });
          if (src) {
            animate(gx, src.left + src.width / 2 - GHOST / 2, { type: "spring", stiffness: 260, damping: 24 });
            animate(gy, src.top + src.height / 2 - GHOST / 2, { type: "spring", stiffness: 260, damping: 24 });
          }
          window.setTimeout(() => setGhost(null), 360);
        }
      };

      const onCancel = (ev: PointerEvent) => {
        if (ev.pointerId !== p.pointerId) return;
        const wasActive = p.active;
        finish();
        if (wasActive) setGhost(null);
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);

      if (p.pointerType === "touch") {
        // long-press to pick up, so vertical page scrolling still works
        p.holdTimer = window.setTimeout(() => activate(p.startX, p.startY), 260);
      }
    },
    [commit, gx, gy, hitTest, preventTouchScroll, swallowNextClick, teardown, tiltTarget, zoneCenter]
  );

  /* ------------------------------ tap-to-add ------------------------------ */

  const quickAdd = useCallback<DragActions["quickAdd"]>(
    (toy, from, opts) => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const to = zoneCenter("dock");
      if (reduce) {
        commit(toy, to, opts);
        return;
      }
      const r = from?.getBoundingClientRect();
      const size = r ? clamp(Math.min(r.width, r.height), 72, 150) : 96;
      const fromPt = r
        ? { x: r.left + r.width / 2, y: r.top + r.height / 2, size }
        : { x: window.innerWidth / 2, y: window.innerHeight * 0.6, size };
      flightKey.current += 1;
      setFlights((f) => [...f, { key: flightKey.current, toy, opts, from: fromPt, to }]);
    },
    [commit, zoneCenter]
  );

  const finishFlight = useCallback(
    (flight: Flight) => {
      setFlights((f) => f.filter((x) => x.key !== flight.key));
      commit(flight.toy, flight.to, flight.opts);
    },
    [commit]
  );

  /* -------------------------------- render -------------------------------- */

  const actions = useMemo<DragActions>(
    () => ({ registerDropZone, beginDrag, quickAdd }),
    [registerDropZone, beginDrag, quickAdd]
  );
  const state = useMemo<DragState>(
    () => ({ dragging: ghost?.phase === "drag" ? ghost.toy : null, overZone }),
    [ghost, overZone]
  );

  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={state}>
        {children}

        <div className="sr-only" role="status" aria-live="polite">
          {announcement}
        </div>

        {/* the toy you are carrying */}
        <AnimatePresence>
          {ghost && (
            <motion.div
              key="ghost"
              aria-hidden="true"
              className="pointer-events-none fixed left-0 top-0 z-[120]"
              style={{ x: gx, y: gy, rotate: tilt, width: GHOST, height: GHOST }}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{
                scale: ghost.phase === "drop" ? 0.3 : overZone ? 0.72 : 0.95,
                opacity: ghost.phase === "drop" ? 0.2 : 1,
              }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 24 }}
            >
              <div
                className={`relative h-full w-full overflow-hidden border-[5px] border-bone shadow-[0_30px_50px_-18px_rgba(17,26,48,0.6)] ${SHAPE_CLASS[ghost.toy.shape]}`}
                style={{ backgroundColor: ghost.toy.tint }}
              >
                <ProductThumb product={ghost.toy} sizes="150px" />
              </div>
              <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-3 py-1 font-display text-[0.7rem] font-bold text-bone">
                {overZone ? "Let go!" : "Into the box →"}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* tap-to-add flights */}
        {flights.map((f) => (
          <motion.div
            key={f.key}
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-[120] overflow-hidden rounded-3xl border-4 border-bone shadow-[0_24px_40px_-16px_rgba(17,26,48,0.55)]"
            style={{
              width: f.from.size,
              height: f.from.size,
              marginLeft: -f.from.size / 2,
              marginTop: -f.from.size / 2,
              backgroundColor: f.toy.tint,
            }}
            initial={{ x: f.from.x, y: f.from.y, scale: 1, rotate: 0, opacity: 1 }}
            animate={{
              x: [f.from.x, (f.from.x + f.to.x) / 2, f.to.x],
              y: [f.from.y, Math.min(f.from.y, f.to.y) - 130, f.to.y],
              scale: [1, 1.1, 0.25],
              rotate: [0, -10, 26],
              opacity: [1, 1, 0.85],
            }}
            transition={{ duration: 0.85, times: [0, 0.45, 1], ease: "easeInOut" }}
            onAnimationComplete={() => finishFlight(f)}
          >
            <ProductThumb product={f.toy} sizes="150px" />
          </motion.div>
        ))}
      </StateContext.Provider>
    </ActionsContext.Provider>
  );
}
