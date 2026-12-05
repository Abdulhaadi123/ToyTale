"use client";

import { useCallback, useMemo } from "react";
import { api } from "@/lib/api";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useHydrated } from "@/hooks/useHydrated";
import { useAccountStore } from "@/store/useAccountStore";
import { useLiveOrdersStore } from "@/store/useLiveOrdersStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useWishlistStore } from "@/store/useShopperStore";
import { makeDefault, removeAddress, upsertAddress, type AddressInput } from "./addresses";
import type { Profile, SessionInfo } from "./types";

export type ActionResult = { ok: true } | { ok: false; error: string; fields?: Record<string, string> };

export interface AccountActions {
  updateProfile: (patch: { name?: string; phone?: string; newsletter?: boolean }) => Promise<ActionResult>;
  saveAddress: (a: AddressInput) => Promise<ActionResult>;
  removeAddress: (id: string) => Promise<ActionResult>;
  setDefaultAddress: (id: string) => Promise<ActionResult>;
  changePassword: (current: string, next: string) => Promise<ActionResult>;
  deleteAccount: (password: string) => Promise<ActionResult>;
  resendVerification: () => Promise<ActionResult>;
  logout: () => Promise<void>;
}

export interface AccountView {
  /** false until we know whether someone is signed in (so the page doesn't flash the wrong state) */
  ready: boolean;
  profile: Profile | null;
  session: SessionInfo | null;
  /** true when Firebase is on and this is a real account; false for the browser-only demo account */
  live: boolean;
}

const done: ActionResult = { ok: true };

/**
 * The signed-in customer, whichever way accounts are kept: a real Firebase account when the backend is on, or the
 * browser-only demo account when it is not. Pages use this one hook and never need to know which.
 */
export function useAccount(): AccountView & { actions: AccountActions } {
  const live = useBackendLive();
  const hydrated = useHydrated();
  const demoProfile = useAccountStore((s) => (s.sessionEmail ? (s.profiles[s.sessionEmail] ?? null) : null));
  const demo = useAccountStore;
  const status = useSessionStore((s) => s.status);
  const user = useSessionStore((s) => s.user);
  const liveProfile = useSessionStore((s) => s.profile);

  const liveAction = useCallback(async (run: () => ReturnType<typeof api<{ profile: Profile }>>): Promise<ActionResult> => {
    const res = await run();
    if (!res.ok) return { ok: false, error: res.error, fields: res.fields };
    useSessionStore.getState().setProfile(res.data.profile);
    return done;
  }, []);

  const actions = useMemo<AccountActions>(() => {
    if (!live) {
      return {
        updateProfile: async (patch) => (demo.getState().updateProfile(patch), done),
        saveAddress: async (a) => (demo.getState().saveAddress(a), done),
        removeAddress: async (id) => (demo.getState().removeAddress(id), done),
        setDefaultAddress: async (id) => (demo.getState().setDefaultAddress(id), done),
        changePassword: async () => ({ ok: false, error: "Demo accounts have no password." }),
        deleteAccount: async () => (demo.getState().deleteAccount(), done),
        resendVerification: async () => done,
        logout: async () => demo.getState().logout(),
      };
    }
    const currentAddresses = () => useSessionStore.getState().profile?.addresses ?? [];
    return {
      updateProfile: (patch) => liveAction(() => api("PATCH", "/api/account", patch)),
      saveAddress: (a) => liveAction(() => api("PUT", "/api/account/addresses", upsertAddress(currentAddresses(), a))),
      removeAddress: (id) => liveAction(() => api("PUT", "/api/account/addresses", removeAddress(currentAddresses(), id))),
      setDefaultAddress: (id) => liveAction(() => api("PUT", "/api/account/addresses", makeDefault(currentAddresses(), id))),
      changePassword: async (currentPassword, newPassword) => {
        const res = await api("POST", "/api/account/password", { currentPassword, newPassword });
        return res.ok ? done : { ok: false, error: res.error, fields: res.fields };
      },
      deleteAccount: async (password) => {
        const res = await api("DELETE", "/api/account", { password });
        if (!res.ok) return { ok: false, error: res.error, fields: res.fields };
        useSessionStore.getState().clear();
        return done;
      },
      resendVerification: async () => {
        const res = await api("POST", "/api/auth/verify");
        return res.ok ? done : { ok: false, error: res.error };
      },
      logout: async () => {
        await api("POST", "/api/auth/logout");
        useSessionStore.getState().clear();
        // the next person on a shared computer should not see this customer's saved toys or orders
        useWishlistStore.getState().clear();
        useLiveOrdersStore.getState().clear();
      },
    };
  }, [live, demo, liveAction]);

  if (live) return { ready: status === "ready", profile: liveProfile, session: user, live, actions };
  return { ready: hydrated, profile: demoProfile, session: null, live, actions };
}
