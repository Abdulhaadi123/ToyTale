import type { CardShape } from "@/data/toys";
import { cn } from "@/lib/cn";
import { wash } from "@/lib/color";
import { SHAPE_BOX, SHAPE_RADIUS } from "@/lib/shapes";

/**
 * The soft, pale silhouette that sits behind a toy. Size, radius and colour all
 * transition, so a stage can morph from one toy's shape to the next.
 */
export function StageShape({
  shape,
  tint,
  className,
  scale = 1,
  strength = 38,
}: {
  shape: CardShape;
  tint: string;
  className?: string;
  /** multiply the box (1 = default) */
  scale?: number;
  /** how much of the toy's colour is kept (the rest is paper) */
  strength?: number;
}) {
  const box = SHAPE_BOX[shape];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[width,height,background-color,border-radius,opacity] duration-[900ms] ease-out-expo",
        className
      )}
      style={{
        width: `${box.w * scale}%`,
        height: `${box.h * scale}%`,
        background: wash(tint, strength),
        borderRadius: SHAPE_RADIUS[shape],
      }}
    />
  );
}
