import type { CardShape } from "@/data/toys";

/** Each toy gets its own Montessori-style frame instead of a generic card. */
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
