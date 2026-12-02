"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import type { ToyProduct } from "@/data/toys";
import { playToyBoxDropSound, playWoodTapSound } from "@/lib/audio";
import { useToyBoxStore } from "@/store/useToyBoxStore";

interface DragState {
  toy: ToyProduct;
  x: number;
  y: number;
  tilt: number;
  active: boolean;
}

interface DragDropContextValue {
  dropZoneRef: React.RefObject<HTMLDivElement | null>;
  activeDragToy: ToyProduct | null;
  isHoveringDropZone: boolean;
  boxBounceKey: number;
  recentDroppedToy: ToyProduct | null;
  startToyDrag: (toy: ToyProduct, e: React.PointerEvent) => void;
  quickAddToy: (toy: ToyProduct, sourceX?: number, sourceY?: number) => void;
}

const DragDropContext = createContext<DragDropContextValue | null>(null);

export function DragDropProvider({ children }: { children: React.ReactNode }) {
  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [isHoveringDropZone, setIsHoveringDropZone] = useState(false);
  const [boxBounceKey, setBoxBounceKey] = useState(0);
  const [recentDroppedToy, setRecentDroppedToy] = useState<ToyProduct | null>(
    null
  );

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDragRef = useRef<{
    toy: ToyProduct;
    startX: number;
    startY: number;
    lastX: number;
    activated: boolean;
  } | null>(null);

  const addToBox = useToyBoxStore((s) => s.addToBox);
  const soundEnabled = useToyBoxStore((s) => s.soundEnabled);

  const checkPointerInDropZone = useCallback(
    (clientX: number, clientY: number) => {
      const el = dropZoneRef.current;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      const padX = 72;
      const padY = 82;
      return (
        clientX >= rect.left - padX &&
        clientX <= rect.right + padX &&
        clientY >= rect.top - padY &&
        clientY <= rect.bottom + padY
      );
    },
    []
  );

  const celebrateDrop = useCallback(
    (toy: ToyProduct, originX?: number, originY?: number) => {
      addToBox(toy);
      playToyBoxDropSound(soundEnabled);
      setBoxBounceKey((k) => k + 1);
      setRecentDroppedToy(toy);

      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setRecentDroppedToy(null);
      }, 2200);

      if (typeof window !== "undefined") {
        let normX = 0.5;
        let normY = 0.88;

        const el = dropZoneRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          normX = (rect.left + rect.width / 2) / window.innerWidth;
          normY = (rect.top + rect.height / 2) / window.innerHeight;
        } else if (originX !== undefined && originY !== undefined) {
          normX = originX / window.innerWidth;
          normY = originY / window.innerHeight;
        }

        confetti({
          particleCount: 42,
          spread: 74,
          startVelocity: 28,
          scalar: 0.85,
          origin: { x: normX, y: Math.min(0.92, Math.max(0.15, normY)) },
          colors: [toy.accentHex, "#F3A83B", "#5C8D73", "#D96B43", "#4F86F7"],
          disableForReducedMotion: true,
        });
      }
    },
    [addToBox, soundEnabled]
  );

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const pending = pendingDragRef.current;
      if (!pending) return;

      const dist = Math.hypot(
        e.clientX - pending.startX,
        e.clientY - pending.startY
      );

      if (!pending.activated) {
        if (dist < 7) return;
        pending.activated = true;
        playWoodTapSound(soundEnabled);
      }

      const dx = e.clientX - pending.lastX;
      pending.lastX = e.clientX;
      const tilt = Math.max(-18, Math.min(18, dx * 0.75));

      setDragState({
        toy: pending.toy,
        x: e.clientX,
        y: e.clientY,
        tilt,
        active: true,
      });

      setIsHoveringDropZone(checkPointerInDropZone(e.clientX, e.clientY));
    };

    const onPointerUp = (e: PointerEvent) => {
      const pending = pendingDragRef.current;
      if (!pending) return;
      pendingDragRef.current = null;

      const wasActive = pending.activated;
      const toy = pending.toy;
      setDragState(null);
      setIsHoveringDropZone(false);

      if (wasActive && checkPointerInDropZone(e.clientX, e.clientY)) {
        celebrateDrop(toy, e.clientX, e.clientY);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [celebrateDrop, checkPointerInDropZone, soundEnabled]);

  const startToyDrag = useCallback((toy: ToyProduct, e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    pendingDragRef.current = {
      toy,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      activated: false,
    };
  }, []);

  const quickAddToy = useCallback(
    (toy: ToyProduct, sourceX?: number, sourceY?: number) => {
      celebrateDrop(toy, sourceX, sourceY);
    },
    [celebrateDrop]
  );

  return (
    <DragDropContext.Provider
      value={{
        dropZoneRef,
        activeDragToy: dragState?.active ? dragState.toy : null,
        isHoveringDropZone,
        boxBounceKey,
        recentDroppedToy,
        startToyDrag,
        quickAddToy,
      }}
    >
      {children}

      {/* Global Fixed Drag Portal — floats cleanly above GSAP pinned layers */}
      <AnimatePresence>
        {dragState?.active && (
          <motion.div
            key="drag-portal-ghost"
            initial={{ scale: 0.92, opacity: 0.85 }}
            animate={{
              scale: isHoveringDropZone ? 0.52 : 0.78,
              opacity: 1,
              rotate: dragState.tilt,
            }}
            exit={{ scale: 0.25, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className="pointer-events-none fixed left-0 top-0 z-[120]"
            style={{
              x: dragState.x - 84,
              y: dragState.y - 84,
            }}
          >
            <div className="relative h-42 w-42 overflow-hidden rounded-3xl border-2 border-white bg-[#FAF6EE] shadow-[0_32px_64px_-16px_rgba(17,21,28,0.45)]">
              <Image
                src={dragState.toy.image}
                alt={dragState.toy.name}
                fill
                sizes="168px"
                className="object-cover"
              />
              <div
                className="absolute inset-x-0 bottom-0 px-3 py-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: dragState.toy.accentHex }}
              >
                {isHoveringDropZone ? "Release to Pack" : "Drop in Crate ↓"}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </DragDropContext.Provider>
  );
}

export function useDragDrop() {
  const ctx = useContext(DragDropContext);
  if (!ctx) {
    throw new Error("useDragDrop must be used inside DragDropProvider");
  }
  return ctx;
}
