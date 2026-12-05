"use client";

import { useMemo } from "react";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useCatalog, useSettings } from "@/components/backend/CatalogProvider";
import type { Category } from "@/data/catalog";
import { useHydrated } from "@/hooks/useHydrated";
import { useAdminStore } from "@/store/useAdminStore";

/**
 * The categories shoppers see in menus and filters: everything the shop owner has not hidden. With Firebase on that
 * list comes from the saved store settings (so it is right in the very first HTML); the demo keeps it in this browser.
 */
export function useVisibleCategories(): Category[] {
  const live = useBackendLive();
  const settings = useSettings();
  const { categories } = useCatalog();
  const hydrated = useHydrated();
  const demoHidden = useAdminStore((s) => s.hiddenCategories);
  return useMemo(() => {
    if (live) {
      const off = new Set(settings.hiddenCategories);
      return categories.filter((c) => !off.has(c.id));
    }
    return hydrated ? categories.filter((c) => !demoHidden[c.id]) : categories;
  }, [live, categories, settings.hiddenCategories, hydrated, demoHidden]);
}
