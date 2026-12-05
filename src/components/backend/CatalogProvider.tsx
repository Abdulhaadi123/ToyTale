"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import type { Category } from "@/data/catalog/categories";
import { makeCatalog, type Catalog } from "@/data/catalog/catalog";
import type { ProductSummary } from "@/data/catalog/types";
import type { LinksContent } from "@/data/content";
import type { StoreSettings } from "@/data/settings";
import { setClientShop } from "@/lib/commerce/registry";
import { useBackendLive } from "./BackendProvider";

const CatalogContext = createContext<Catalog | null>(null);
const SettingsContext = createContext<StoreSettings | null>(null);
const LinksContext = createContext<LinksContent | null>(null);

/**
 * The shop's products, settings and menu links, handed down once from the server layout. Everything in the browser
 * that needs to look a product up (the cart, wishlist, search, menus) reads them here instead of bundling the catalogue.
 */
export function ShopDataProvider({ products, categories, settings, links, children }: { products: ProductSummary[]; categories: Category[]; settings: StoreSettings; links: LinksContent; children: ReactNode }) {
  const catalog = useMemo(() => makeCatalog(products, categories), [products, categories]);
  const live = useBackendLive();
  useEffect(() => setClientShop(catalog, live, settings), [catalog, live, settings]);
  return (
    <SettingsContext.Provider value={settings}>
      <LinksContext.Provider value={links}>
        <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>
      </LinksContext.Provider>
    </SettingsContext.Provider>
  );
}

export function useCatalog(): Catalog {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("useCatalog must be used inside the ShopDataProvider (the root layout provides it).");
  return catalog;
}

export function useSettings(): StoreSettings {
  const settings = useContext(SettingsContext);
  if (!settings) throw new Error("useSettings must be used inside the ShopDataProvider (the root layout provides it).");
  return settings;
}

/** The footer links, footer line and popular searches the owner has set (or the shipped ones). */
export function useSiteLinks(): LinksContent {
  const links = useContext(LinksContext);
  if (!links) throw new Error("useSiteLinks must be used inside the ShopDataProvider (the root layout provides it).");
  return links;
}

/** Looks up the shop product that goes with one of the six story toys. The server guarantees these always exist. */
export function useProductOf(): (toy: { id: string }) => ProductSummary {
  const catalog = useCatalog();
  return (toy) => catalog.byId[toy.id];
}
