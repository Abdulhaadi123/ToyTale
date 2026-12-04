"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";

const BrandStoryMode = dynamic(() => import("./BrandStoryMode").then((m) => m.BrandStoryMode), { ssr: false });

interface StoryModeApi {
  open: (startAt?: number) => void;
}
const Ctx = createContext<StoryModeApi | null>(null);

export function useStoryMode(): StoryModeApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStoryMode must be used inside StoryModeProvider");
  return ctx;
}

/** Same thing, but null where there is no story mode (so shared parts, like the chapter rail, can adapt). */
export function useStoryModeOptional(): StoryModeApi | null {
  return useContext(Ctx);
}

/** Holds the full-screen story mode for the About page and lets any button open it. */
export function StoryModeProvider({ children }: { children: ReactNode }) {
  const [at, setAt] = useState<number | null>(null);
  const open = useCallback((startAt = 0) => setAt(startAt), []);
  const api = useMemo(() => ({ open }), [open]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <AnimatePresence>{at !== null && <BrandStoryMode key="story-mode" startAt={at} onClose={() => setAt(null)} />}</AnimatePresence>
    </Ctx.Provider>
  );
}

export function PlayStoryButton({ children, className, startAt = 0 }: { children: ReactNode; className?: string; startAt?: number }) {
  const { open } = useStoryMode();
  return (
    <button type="button" onClick={() => open(startAt)} className={className}>
      {children}
    </button>
  );
}
