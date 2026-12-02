"use client";

import { create } from "zustand";

export interface ChapterInfo {
  index: number;
  total: number;
  label: string;
}

interface UIState {
  /** the intro loader has finished (or was skipped) */
  introDone: boolean;
  menuOpen: boolean;
  chapter: ChapterInfo | null;
  /** the finale's big box is on screen, so the floating dock steps aside */
  dockHidden: boolean;
  setDockHidden: (hidden: boolean) => void;
  setIntroDone: (done: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  setChapter: (chapter: ChapterInfo | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  introDone: false,
  menuOpen: false,
  chapter: null,
  dockHidden: false,
  setDockHidden: (dockHidden) => set({ dockHidden }),
  setIntroDone: (introDone) => set({ introDone }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setChapter: (chapter) => set({ chapter }),
}));
