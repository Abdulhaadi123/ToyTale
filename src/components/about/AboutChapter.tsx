"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useChapterMarker } from "@/hooks/useChapterMarker";
import { SectionEdge } from "@/components/ui/SectionEdge";

/**
 * One chapter of the About story: it has an id the chapter rail can jump to, tells the rail when it is on
 * screen, and sits on its own colour with the paper-cut seam above it.
 */
export function AboutChapter({
  n,
  total,
  label,
  color,
  className,
  style,
  edge = true,
  children,
}: {
  n: number;
  total: number;
  label: string;
  color: string;
  className?: string;
  style?: CSSProperties;
  edge?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useChapterMarker(ref, n, total, label);
  return (
    <section ref={ref} id={`chapter-${n}`} aria-label={`Chapter ${n}: ${label}`} className={cn("relative", className)} style={{ backgroundColor: color, ...style }}>
      {edge && <SectionEdge color={color} />}
      {children}
    </section>
  );
}
