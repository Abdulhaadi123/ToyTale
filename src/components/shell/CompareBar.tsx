"use client";

import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Scale, X } from "lucide-react";
import { useLiveProducts } from "@/lib/commerce/live";
import { useHydrated } from "@/hooks/useHydrated";
import { COMPARE_MAX, useCompareStore } from "@/store/useShopperStore";
import { ProductThumb } from "@/components/product/ProductThumb";
import { TLink } from "./Transition";

const SHOW_ON = ["/shop", "/category", "/search", "/collections", "/product", "/wishlist"];

/** A slim bar that appears once you start comparing products. */
export function CompareBar() {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const ids = useCompareStore((s) => s.ids);
  const remove = useCompareStore((s) => s.remove);
  const clear = useCompareStore((s) => s.clear);
  const products = useLiveProducts(ids);
  const visible = hydrated && products.length > 0 && SHOW_ON.some((p) => pathname.startsWith(p));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 340, damping: 32 }}
          className="fixed bottom-4 left-1/2 z-[54] flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-3 rounded-full bg-ink py-2.5 pl-3 pr-3 text-bone shadow-lift sm:bottom-6"
          role="region"
          aria-label="Compare products"
        >
          <ul className="flex items-center -space-x-2">
            {products.map((p) => (
              <li key={p.id} className="relative">
                <span className="block h-10 w-10 overflow-hidden rounded-full ring-2 ring-ink">
                  <ProductThumb product={p} sizes="40px" />
                </span>
                <button type="button" onClick={() => remove(p.id)} aria-label={`Remove ${p.name} from compare`} className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-clay text-bone">
                  <X className="h-2.5 w-2.5" strokeWidth={3} />
                </button>
              </li>
            ))}
          </ul>
          <span className="hidden whitespace-nowrap text-sm font-semibold sm:block">
            {products.length} / {COMPARE_MAX} to compare
          </span>
          <TLink href="/compare" className="inline-flex h-10 items-center gap-2 rounded-full bg-mustard px-4 font-display text-sm font-bold text-ink">
            <Scale className="h-4 w-4" />
            Compare
          </TLink>
          <button type="button" onClick={clear} aria-label="Clear compare list" className="grid h-8 w-8 place-items-center rounded-full hover:bg-bone/15">
            <X className="h-4 w-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
