/**
 * Soft "wash" of a brand tint: the tint mixed with warm paper. Used for product
 * stages and section backgrounds so photographs sit on a calm, light surface
 * instead of a heavy flat colour.
 */
export const PAPER = "#fbf7ee";

export function wash(hex: string, strength = 70): string {
  return `color-mix(in srgb, ${hex} ${strength}%, ${PAPER})`;
}
