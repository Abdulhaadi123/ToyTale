import { useId } from "react";
import { cn } from "@/lib/cn";
import { ART_KINDS, type ArtKind, type Palette } from "./kinds";
import { Defs, type Draw } from "./kit";
import { setA } from "./set-a";
import { setB } from "./set-b";
import { setC } from "./set-c";

export { ART_KINDS };
export type { ArtKind, Palette };

const DRAWS: Partial<Record<ArtKind, Draw>> = { ...setA, ...setB, ...setC };

/** Kinds that are listed but have no drawing yet (should always be empty). */
export const MISSING_ART = ART_KINDS.filter((k) => !DRAWS[k]);

export interface ArtZoom {
  /** centre of the detail, in the 200 × 200 drawing space */
  x: number;
  y: number;
  /** 1 = whole drawing */
  z: number;
}

/**
 * A procedural product illustration. Pure SVG, so it is crisp at any size,
 * costs no network request and can be re-coloured per product or variant.
 */
export function ProductArt({
  art,
  palette,
  label,
  zoom,
  title,
  className,
}: {
  art: ArtKind;
  palette: Palette;
  label?: string;
  zoom?: ArtZoom;
  title?: string;
  className?: string;
}) {
  const id = useId();
  const u = `a${id.replace(/[^a-z0-9]/gi, "")}`;
  const draw = DRAWS[art];
  let viewBox = "0 0 200 200";
  if (zoom && zoom.z > 1) {
    const size = 200 / zoom.z;
    const x0 = Math.min(200 - size, Math.max(0, zoom.x - size / 2));
    const y0 = Math.min(200 - size, Math.max(0, zoom.y - size / 2));
    viewBox = `${x0.toFixed(1)} ${y0.toFixed(1)} ${size.toFixed(1)} ${size.toFixed(1)}`;
  }
  return (
    <svg
      viewBox={viewBox}
      className={cn("block h-full w-full", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <Defs u={u} />
      {draw ? draw({ c: palette, u, label }) : null}
    </svg>
  );
}
