"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/cn";
import { useUIStore } from "@/store/useUIStore";

/** A coupon code that copies itself. */
export function CopyCode({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      useUIStore.getState().pushToast(`Code ${code} copied. Paste it in your cart.`, { tone: "success" });
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      useUIStore.getState().pushToast(`Your code is ${code}.`, { tone: "info" });
    }
  };
  return (
    <button type="button" onClick={copy} aria-label={`Copy coupon code ${code}`} className={cn("inline-flex h-12 items-center gap-3 rounded-full border-2 border-dashed border-ink/40 bg-bone px-5 font-display font-extrabold tracking-wider transition-colors hover:border-ink hover:bg-ink hover:text-bone", className)}>
      {code}
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
    </button>
  );
}
