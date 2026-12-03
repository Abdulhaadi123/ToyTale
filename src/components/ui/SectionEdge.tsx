import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

/**
 * The paper-cut seam that joins one chapter to the next. Pass the colour of the
 * section it sits on; omit it to follow the parent's (possibly animating) background.
 */
export function SectionEdge({
  color,
  position = "top",
  className,
}: {
  color?: string;
  position?: "top" | "bottom";
  className?: string;
}) {
  const style = color ? ({ ["--edge" as string]: color } as CSSProperties) : undefined;
  return (
    <div
      aria-hidden="true"
      className={cn("edge", position === "top" ? "edge-top" : "edge-bottom", className)}
      style={style}
    />
  );
}
