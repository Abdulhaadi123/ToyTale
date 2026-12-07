"use client";

import { useMemo } from "react";
import { CATEGORIES, type Category } from "@/data/catalog";
import { useHydrated } from "@/hooks/useHydrated";
import { useAdminStore } from "@/store/useAdminStore";

/** The categories shoppers see in menus and filters: everything the admin has not hidden. */
export function useVisibleCategories(): Category[] {
  const hydrated = useHydrated();
  const hidden = useAdminStore((s) => s.hiddenCategories);
  return useMemo(() => (hydrated ? CATEGORIES.filter((c) => !hidden[c.id]) : CATEGORIES), [hydrated, hidden]);
}
