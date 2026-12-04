"use client";

import { create } from "zustand";
import { api } from "@/lib/api";
import type { Profile, SessionInfo } from "@/lib/account/types";

/**
 * Who is signed in, when Firebase is switched on. The real session lives in an HttpOnly cookie that scripts
 * cannot read; this store only holds what the server told us about the person, so the header and the account
 * pages can show it.
 */
interface SessionState {
  status: "idle" | "loading" | "ready";
  user: SessionInfo | null;
  profile: Profile | null;
  load: () => Promise<void>;
  setSession: (user: SessionInfo, profile: Profile) => void;
  setProfile: (profile: Profile) => void;
  clear: () => void;
}

export const useSessionStore = create<SessionState>()((set, get) => ({
  status: "idle",
  user: null,
  profile: null,
  load: async () => {
    if (get().status !== "idle") return;
    set({ status: "loading" });
    const res = await api<{ user: SessionInfo | null; profile: Profile | null }>("GET", "/api/auth/me");
    set({ status: "ready", user: res.ok ? res.data.user : null, profile: res.ok ? res.data.profile : null });
  },
  setSession: (user, profile) => set({ status: "ready", user, profile }),
  setProfile: (profile) => set({ profile }),
  clear: () => set({ status: "ready", user: null, profile: null }),
}));
