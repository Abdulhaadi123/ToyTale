/**
 * The maths of looking closer at a picture: zoom in and out, move around, and never show the empty edge.
 *
 * A "view" says how the picture is placed inside its frame: it is scaled by `s` (1 = the whole picture fits the
 * frame, 4 = four times bigger) and then moved by (x, y) pixels. The scaling is done from the frame's top-left
 * corner, so a point of the picture at (cx, cy) shows up at (x + s * cx, y + s * cy).
 *
 * Plain functions only (no browser, no React), so they are easy to test.
 */

export interface ZoomView {
  /** how much bigger than the fitted picture, 1 to ZOOM_MAX */
  s: number;
  /** how far the picture is moved sideways, in pixels (0 or negative once it is bigger than the frame) */
  x: number;
  /** how far the picture is moved up or down, in pixels (0 or negative once it is bigger than the frame) */
  y: number;
}

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;
/** the stops the + and - buttons (and the keyboard) move between */
export const ZOOM_STEPS: readonly number[] = [1, 1.5, 2, 3, 4];
/** how far a double click or double tap goes in */
export const ZOOM_DOUBLE = 2.5;

export const REST: ZoomView = { s: 1, x: 0, y: 0 };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Keep the zoom between the smallest and biggest allowed. */
export function clampScale(s: number): number {
  if (!Number.isFinite(s)) return ZOOM_MIN;
  return clamp(s, ZOOM_MIN, ZOOM_MAX);
}

/** Keep the picture covering the frame: no empty strip can ever show at an edge. `w` and `h` are the frame's size. */
export function clampView(view: ZoomView, w: number, h: number): ZoomView {
  const s = clampScale(view.s);
  if (s <= ZOOM_MIN) return { s: ZOOM_MIN, x: 0, y: 0 };
  return {
    s,
    x: clamp(Number.isFinite(view.x) ? view.x : 0, Math.min(0, w * (1 - s)), 0),
    y: clamp(Number.isFinite(view.y) ? view.y : 0, Math.min(0, h * (1 - s)), 0),
  };
}

/** Change the zoom to `next` while the point (px, py) of the frame stays exactly where it is, as with a pinch or a wheel. */
export function zoomAbout(view: ZoomView, next: number, px: number, py: number, w: number, h: number): ZoomView {
  const s = clampScale(next);
  // the picture point under the finger, then place the new scale so that same point is still under it
  const cx = (px - view.x) / view.s;
  const cy = (py - view.y) / view.s;
  return clampView({ s, x: px - cx * s, y: py - cy * s }, w, h);
}

/** Move the picture by (dx, dy) pixels, as a drag does. */
export function panBy(view: ZoomView, dx: number, dy: number, w: number, h: number): ZoomView {
  return clampView({ s: view.s, x: view.x + dx, y: view.y + dy }, w, h);
}

/** The next stop up from where we are (the biggest stop stays the biggest). */
export function stepUp(s: number): number {
  for (const stop of ZOOM_STEPS) if (stop > s + 0.01) return stop;
  return ZOOM_MAX;
}

/** The next stop down from where we are (never below the whole picture). */
export function stepDown(s: number): number {
  for (let i = ZOOM_STEPS.length - 1; i >= 0; i--) if (ZOOM_STEPS[i] < s - 0.01) return ZOOM_STEPS[i];
  return ZOOM_MIN;
}

/**
 * Two fingers: `start` is the view when the second finger went down, `a` its two fingers' middle point and `distA`
 * how far apart they were; `b` and `distB` are the same now. The picture grows with the fingers moving apart and
 * follows the middle point, so the spot between the fingers stays between the fingers.
 */
export function pinch(
  start: ZoomView,
  a: { x: number; y: number },
  distA: number,
  b: { x: number; y: number },
  distB: number,
  w: number,
  h: number
): ZoomView {
  const ratio = distA > 0 ? distB / distA : 1;
  const s = clampScale(start.s * ratio);
  const cx = (a.x - start.x) / start.s;
  const cy = (a.y - start.y) / start.s;
  return clampView({ s, x: b.x - cx * s, y: b.y - cy * s }, w, h);
}

/** How much one wheel (or trackpad pinch) event zooms: a mouse notch is a clear step, a trackpad's small events are smooth. */
export function wheelFactor(deltaY: number, deltaMode = 0): number {
  const dy = deltaMode === 1 ? deltaY * 40 : deltaMode === 2 ? deltaY * 400 : deltaY;
  if (!dy) return 1;
  if (Math.abs(dy) >= 50) return dy < 0 ? 1.25 : 0.8;
  return Math.exp(-dy * 0.01);
}

/** "150%", rounded to the nearest 5% so it does not flicker while a gesture is moving. */
export function zoomLabel(s: number): string {
  return `${Math.round((s * 100) / 5) * 5}%`;
}

/** The CSS transform for a view; an empty string at rest, so a picture that is not zoomed is exactly as it always was. */
export function viewTransform(view: ZoomView): string {
  if (view.s <= ZOOM_MIN && view.x === 0 && view.y === 0) return "";
  return `translate3d(${view.x.toFixed(2)}px, ${view.y.toFixed(2)}px, 0) scale(${view.s.toFixed(4)})`;
}
