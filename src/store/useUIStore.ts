"use client";

import { create } from "zustand";

export interface ChapterInfo {
  index: number;
  total: number;
  label: string;
}

export interface Toast {
  id: number;
  message: string;
  tone: "success" | "info" | "error";
  /** an optional action, e.g. "View cart" */
  action?: { label: string; href: string };
}

interface UIState {
  /** the intro loader has finished (or was skipped) */
  introDone: boolean;
  menuOpen: boolean;
  searchOpen: boolean;
  chapter: ChapterInfo | null;
  /** the finale's big box is on screen, so the floating dock steps aside */
  dockHidden: boolean;
  toasts: Toast[];
  setDockHidden: (hidden: boolean) => void;
  setIntroDone: (done: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setChapter: (chapter: ChapterInfo | null) => void;
  pushToast: (message: string, opts?: { tone?: Toast["tone"]; action?: Toast["action"] }) => void;
  dismissToast: (id: number) => void;
}

let toastId = 0;

export const useUIStore = create<UIState>((set, get) => ({
  introDone: false,
  menuOpen: false,
  searchOpen: false,
  chapter: null,
  dockHidden: false,
  toasts: [],
  setDockHidden: (dockHidden) => set({ dockHidden }),
  setIntroDone: (introDone) => set({ introDone }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setChapter: (chapter) => set({ chapter }),
  pushToast: (message, opts = {}) => {
    const id = ++toastId;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, tone: opts.tone ?? "success", action: opts.action }] }));
    window.setTimeout(() => get().dismissToast(id), 4200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
