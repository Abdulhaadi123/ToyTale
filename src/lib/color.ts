/**
 * Soft "wash" of a brand tint: the tint mixed with warm paper. Used for product
 * stages and section backgrounds so photographs sit on a calm, light surface
 * instead of a heavy flat colour.
 */
export const PAPER = "#fbf7ee";

export function wash(hex: string, strength = 70): string {
  return `color-mix(in srgb, ${hex} ${strength}%, ${PAPER})`;
}

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
};

/** Mix two hex colours; `t` is how much of `b` (0–1). Returns a hex string, so it is safe in serialised data. */
export function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const f = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${f(ar, br)}${f(ag, bg)}${f(ab, bb)}`;
}
