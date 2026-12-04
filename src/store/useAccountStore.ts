"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { makeDefault, removeAddress, upsertAddress, type AddressInput } from "@/lib/account/addresses";
import type { Profile, SavedAddress } from "@/lib/account/types";

export type { Profile, SavedAddress };

type Result = { ok: true } | { ok: false; error: string };

interface AccountState {
  /** every profile created in this browser, by lower-case email */
  profiles: Record<string, Profile>;
  sessionEmail: string | null;
  register: (input: { name: string; email: string; phone: string; newsletter?: boolean }) => Result;
  login: (email: string) => Result;
  logout: () => void;
  updateProfile: (patch: Partial<Pick<Profile, "name" | "phone" | "newsletter">>) => void;
  saveAddress: (a: AddressInput) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  deleteAccount: () => void;
}

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const key = (email: string) => email.trim().toLowerCase();

/**
 * DEMO ACCOUNTS. There is no server, so a "login" only looks up a profile saved in this
 * browser. No password is stored or checked. Replace this store with real auth later.
 */
export const useAccountStore = create<AccountState>()(
  persist(
    (set, get) => {
      const mutate = (fn: (p: Profile) => Profile) => {
        const { sessionEmail, profiles } = get();
        if (!sessionEmail || !profiles[sessionEmail]) return;
        set({ profiles: { ...profiles, [sessionEmail]: fn(profiles[sessionEmail]) } });
      };
      return {
        profiles: {},
        sessionEmail: null,

        register: ({ name, email, phone, newsletter }) => {
          const k = key(email);
          if (get().profiles[k]) return { ok: false, error: "An account with this email already exists in this browser. Try logging in." };
          const profile: Profile = {
            id: uid(), name: name.trim(), email: email.trim(), phone: phone.trim(),
            createdAt: new Date().toISOString(), addresses: [], newsletter: !!newsletter,
          };
          set((s) => ({ profiles: { ...s.profiles, [k]: profile }, sessionEmail: k }));
          return { ok: true };
        },
        login: (email) => {
          const k = key(email);
          if (!get().profiles[k]) return { ok: false, error: "We could not find an account for this email in this browser. Create one first." };
          set({ sessionEmail: k });
          return { ok: true };
        },
        logout: () => set({ sessionEmail: null }),
        updateProfile: (patch) => mutate((p) => ({ ...p, ...patch })),
        saveAddress: (a) => mutate((p) => ({ ...p, addresses: upsertAddress(p.addresses, a) })),
        removeAddress: (id) => mutate((p) => ({ ...p, addresses: removeAddress(p.addresses, id) })),
        setDefaultAddress: (id) => mutate((p) => ({ ...p, addresses: makeDefault(p.addresses, id) })),
        deleteAccount: () =>
          set((s) => {
            if (!s.sessionEmail) return s;
            const rest = { ...s.profiles };
            delete rest[s.sessionEmail];
            return { profiles: rest, sessionEmail: null };
          }),
      };
    },
    { name: "toytale-account-v1", version: 1 }
  )
);
