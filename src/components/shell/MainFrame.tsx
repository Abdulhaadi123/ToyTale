"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isFullBleedRoute } from "@/data/nav";
import { cn } from "@/lib/cn";

/** Pages that open with a full-bleed scene slide under the floating header; the rest start just below it. */
export function MainFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <main id="main" className={cn(!isFullBleedRoute(pathname) && "pt-[calc(var(--safe-top)-0.25rem)]")}>
      {children}
    </main>
  );
}
