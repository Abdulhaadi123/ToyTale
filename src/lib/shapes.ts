import type { CardShape } from "@/data/toys";

/** Each toy keeps its own Montessori-style silhouette (used for small avatars and drag ghosts). */
export const SHAPE_CLASS: Record<CardShape, string> = {
  arch: "rounded-t-[999px] rounded-b-[1.6rem]",
  squircle: "rounded-[2.6rem]",
  pill: "rounded-[999px]",
  circle: "rounded-full",
  ticket: "rounded-[1.8rem_1.8rem_1.8rem_6rem]",
  blob: "rounded-[58%_42%_55%_45%/48%_56%_44%_52%]",
};

export const SHAPE_ASPECT: Record<CardShape, string> = {
  arch: "aspect-[4/5]",
  squircle: "aspect-square",
  pill: "aspect-[3/4.4]",
  circle: "aspect-square",
  ticket: "aspect-[5/4]",
  blob: "aspect-square",
};

/**
 * The same silhouettes as plain border-radius values. They all have the same
 * shape (four horizontal / four vertical radii) so CSS can morph one into the
 * next when a transition is set on `border-radius`.
 */
export const SHAPE_RADIUS: Record<CardShape, string> = {
  arch: "50% 50% 6% 6% / 62% 62% 6% 6%",
  squircle: "24% 24% 24% 24% / 24% 24% 24% 24%",
  pill: "50% 50% 50% 50% / 30% 30% 30% 30%",
  circle: "50% 50% 50% 50% / 50% 50% 50% 50%",
  ticket: "9% 9% 9% 32% / 9% 9% 9% 32%",
  blob: "58% 42% 55% 45% / 48% 56% 44% 52%",
};

/**
 * Size of the pale silhouette behind a toy, as % of its square frame. Tall toys get a
 * tall capsule, wide ones a wide arch, so the shape always hugs what is in front of it.
 */
export const SHAPE_BOX: Record<CardShape, { w: number; h: number }> = {
  arch: { w: 76, h: 74 },
  squircle: { w: 74, h: 74 },
  pill: { w: 52, h: 86 },
  circle: { w: 76, h: 76 },
  ticket: { w: 84, h: 66 },
  blob: { w: 78, h: 72 },
};
