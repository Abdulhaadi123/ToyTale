import type { ToyProduct } from "@/data/toys";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * CSS transform that centres the toy in its square photo and zooms in a little,
 * so the product fills its frame. The shift is clamped so the photo's edges can
 * never be pulled into view (which would show as a seam against the backdrop).
 */
export function fitTransform(focus: ToyProduct["focus"], extra = 1): string {
  const z = focus.zoom;
  const max = ((z - 1) * 50) / z;
  const tx = clamp(50 - focus.x, -max, max);
  const ty = clamp(50 - focus.y, -max, max);
  return `scale(${(z * extra).toFixed(3)}) translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%)`;
}

/** Transform-origin-free "look closer" transform: bring point (x, y) to the middle at `zoom`. */
export function closeUpTransform(x: number, y: number, zoom: number): string {
  const max = ((zoom - 1) * 50) / zoom;
  const tx = clamp(50 - x, -max, max);
  const ty = clamp(50 - y, -max, max);
  return `scale(${zoom}) translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%)`;
}

/** Where a point of the raw photo (x / y in %) ends up after `fitTransform`, so overlays still line up. */
export function mapPoint(
  focus: ToyProduct["focus"],
  x: number,
  y: number,
  extra = 1
): { x: number; y: number } {
  const z = focus.zoom;
  const max = ((z - 1) * 50) / z;
  const tx = clamp(50 - focus.x, -max, max);
  const ty = clamp(50 - focus.y, -max, max);
  const k = z * extra;
  return { x: 50 + (x + tx - 50) * k, y: 50 + (y + ty - 50) * k };
}
