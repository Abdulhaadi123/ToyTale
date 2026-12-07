"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Address } from "@/lib/commerce/orders";

export interface SavedAddress extends Address {
  id: string;
  label: string;
  isDefault: boolean;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  addresses: SavedAddress[];
  newsletter: boolean;
}

type Result = { ok: true } | { ok: false; error: string };

interface AccountState {
  /** every profile created in this browser, by lower-case email */
  profiles: Record<string, Profile>;
  sessionEmail: string | null;
  register: (input: { name: string; email: string; phone: string; newsletter?: boolean }) => Result;
  login: (email: string) => Result;
  logout: () => void;
  updateProfile: (patch: Partial<Pick<Profile, "name" | "phone" | "newsletter">>) => void;
  saveAddress: (a: Omit<SavedAddress, "id" | "isDefault"> & { id?: string; isDefault?: boolean }) => void;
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
        saveAddress: (a) =>
          mutate((p) => {
            const id = a.id ?? uid();
            const isDefault = a.isDefault ?? p.addresses.length === 0;
            const next: SavedAddress = { ...a, id, isDefault };
            const others = p.addresses.filter((x) => x.id !== id).map((x) => (isDefault ? { ...x, isDefault: false } : x));
            const list = p.addresses.some((x) => x.id === id)
              ? p.addresses.map((x) => (x.id === id ? next : isDefault ? { ...x, isDefault: false } : x))
              : [...others, next];
            return { ...p, addresses: list };
          }),
        removeAddress: (id) =>
          mutate((p) => {
            const list = p.addresses.filter((a) => a.id !== id);
            if (list.length && !list.some((a) => a.isDefault)) list[0] = { ...list[0], isDefault: true };
            return { ...p, addresses: list };
          }),
        setDefaultAddress: (id) => mutate((p) => ({ ...p, addresses: p.addresses.map((a) => ({ ...a, isDefault: a.id === id })) })),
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
