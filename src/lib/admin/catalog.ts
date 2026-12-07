"use client";

import { useMemo } from "react";
import { PRODUCTS, type ProductSummary } from "@/data/catalog";
import { mergeCatalog } from "@/lib/commerce/live";
import { useAdminStore, type CreatedProduct } from "@/store/useAdminStore";

export interface AdminProduct extends ProductSummary {
  /** hidden from the storefront by the admin */
  hidden: boolean;
  /** added in the admin (lives in this browser only) */
  local: boolean;
}

/** Every product the admin can manage: the built-in catalog and anything added here, hidden ones included. */
export function useAdminCatalog(): AdminProduct[] {
  const edits = useAdminStore((s) => s.edits);
  const created = useAdminStore((s) => s.created);
  const stock = useAdminStore((s) => s.stock);
  return useMemo(() => {
    const visibleEdits = Object.fromEntries(Object.entries(edits).map(([k, v]) => [k, { ...v, hidden: false }]));
    const merged = mergeCatalog(PRODUCTS, { edits: visibleEdits, created: created as CreatedProduct[], stock });
    return merged.map((p) => ({ ...p, hidden: !!edits[p.id]?.hidden, local: p.id.startsWith("local-") }));
  }, [edits, created, stock]);
}

export const LOW_STOCK = 5;
