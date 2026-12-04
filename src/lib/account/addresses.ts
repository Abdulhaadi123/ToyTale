import type { SavedAddress } from "./types";

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export type AddressInput = Omit<SavedAddress, "id" | "isDefault"> & { id?: string; isDefault?: boolean };

/** Add or update one address; the first one saved is the default, and choosing a new default clears the old one. */
export function upsertAddress(list: SavedAddress[], a: AddressInput): SavedAddress[] {
  const id = a.id ?? uid();
  const isDefault = a.isDefault ?? list.length === 0;
  const next: SavedAddress = { ...a, id, isDefault };
  const others = list.filter((x) => x.id !== id).map((x) => (isDefault ? { ...x, isDefault: false } : x));
  return list.some((x) => x.id === id) ? list.map((x) => (x.id === id ? next : isDefault ? { ...x, isDefault: false } : x)) : [...others, next];
}

export function removeAddress(list: SavedAddress[], id: string): SavedAddress[] {
  const next = list.filter((a) => a.id !== id);
  if (next.length && !next.some((a) => a.isDefault)) next[0] = { ...next[0], isDefault: true };
  return next;
}

export function makeDefault(list: SavedAddress[], id: string): SavedAddress[] {
  return list.map((a) => ({ ...a, isDefault: a.id === id }));
}
