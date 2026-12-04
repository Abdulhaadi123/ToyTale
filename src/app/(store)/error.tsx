"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { TLink } from "@/components/shell/Transition";
import { ghostButton, linkButton } from "@/components/ui/EmptyState";

/** If something goes wrong on a shop page, say so kindly and offer a way forward. */
export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="page-container grid min-h-[60vh] place-items-center py-16 text-center">
      <div className="max-w-md">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-clay/15">
          <RotateCcw className="h-9 w-9 text-clay-deep" />
        </span>
        <h1 className="display-md mt-8">Something went wrong</h1>
        <p className="mt-4 leading-relaxed text-ink-soft">This page hit a problem. Your cart and wishlist are safe. Try again, or head back to the shop.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className={linkButton}>
            Try again
          </button>
          <TLink href="/shop" className={ghostButton}>
            Back to the shop
          </TLink>
        </div>
      </div>
    </section>
  );
}
