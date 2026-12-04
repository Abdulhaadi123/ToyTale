"use client";

import { useEffect } from "react";
import { useHydrated } from "@/hooks/useHydrated";
import { useOrdersStore } from "@/store/useOrdersStore";
import { useBackendLive } from "./BackendProvider";
import { useCatalog } from "./CatalogProvider";

/** In the browser-only demo, adds the sample orders (once) so the admin dashboard has something to show. */
export function DemoDataBootstrap() {
  const live = useBackendLive();
  const hydrated = useHydrated();
  const catalog = useCatalog();
  useEffect(() => {
    if (!live && hydrated) useOrdersStore.getState().ensureSeed(catalog.products);
  }, [live, hydrated, catalog]);
  return null;
}
