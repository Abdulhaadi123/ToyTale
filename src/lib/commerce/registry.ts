import { makeCatalog, type Catalog } from "@/data/catalog/catalog";
import { DEFAULT_SETTINGS, type StoreSettings } from "@/data/settings";

/**
 * A handle on the shop's catalogue and settings for code that runs outside React components (the cart store, the order service).
 * Components should use `useCatalog()`; the provider keeps this in step so the plain functions see the same products.
 */
let current: Catalog = makeCatalog([]);
let currentSettings: StoreSettings = DEFAULT_SETTINGS;
let live = false;

export function setClientShop(catalog: Catalog, isLive: boolean, settings: StoreSettings): void {
  current = catalog;
  live = isLive;
  currentSettings = settings;
}

export const clientCatalog = (): Catalog => current;
export const clientSettings = (): StoreSettings => currentSettings;
/** true when Firebase is on: prices, stock and orders come from the server, not from this browser. */
export const clientIsLive = (): boolean => live;
