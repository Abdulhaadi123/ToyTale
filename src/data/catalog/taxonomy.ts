import type { Palette } from "@/components/product/art/kinds";

/** Age bands used for shopping by age. A toy belongs to every band its age range overlaps. */
export const AGE_BANDS = [
  { id: "0-1", label: "0–12 months", short: "0–1 yr", min: 0, max: 1, tint: "#bcd3c2", accent: "#3f6b57" },
  { id: "1-3", label: "1–3 years", short: "1–3 yrs", min: 1, max: 3, tint: "#f1c1b0", accent: "#c8553d" },
  { id: "3-5", label: "3–5 years", short: "3–5 yrs", min: 3, max: 5, tint: "#f5dc9a", accent: "#b07d1c" },
  { id: "5-8", label: "5–8 years", short: "5–8 yrs", min: 5, max: 8, tint: "#a9cade", accent: "#4a7ca3" },
  { id: "8-12", label: "8–12 years", short: "8–12 yrs", min: 8, max: 12, tint: "#cdd5e4", accent: "#46536f" },
  { id: "12+", label: "12+ years", short: "12+ yrs", min: 12, max: 99, tint: "#e8d3e4", accent: "#8b5a8c" },
] as const;
export type AgeBandId = (typeof AGE_BANDS)[number]["id"];

export function ageBandsFor(min: number, max: number): AgeBandId[] {
  return AGE_BANDS.filter((b) => min < b.max && max > b.min).map((b) => b.id);
}

/** "6m – 3 yrs", "0–9 months", "3 – 8 yrs", "12+ yrs". Ages are in years; 0.5 means six months. */
export function formatAge(min: number, max: number): string {
  const months = (n: number) => Math.round(n * 12);
  const years = (n: number) => `${Math.round(n * 10) / 10}`;
  if (max >= 14) return min < 1 && min > 0 ? `${months(min)}m+` : `${years(min)}+ yrs`;
  if (max <= 1) return `${months(min)}–${months(max)} months`;
  if (min < 1) return `${min === 0 ? "0" : `${months(min)}m`} – ${years(max)} yrs`;
  return `${years(min)} – ${years(max)} yrs`;
}

/** What a toy helps a child practise. Phrased as "supports", never as a promise of outcomes. */
export const SKILLS = [
  { id: "fine-motor", label: "Fine motor" },
  { id: "gross-motor", label: "Gross motor" },
  { id: "problem-solving", label: "Problem solving" },
  { id: "creativity", label: "Creativity" },
  { id: "language", label: "Language & literacy" },
  { id: "math-logic", label: "Math & logic" },
  { id: "science", label: "Science & STEM" },
  { id: "social-emotional", label: "Social & emotional" },
  { id: "focus-memory", label: "Focus & memory" },
] as const;
export type SkillId = (typeof SKILLS)[number]["id"];

/** What the toy is for. */
export const PURPOSES = [
  { id: "early-learning", label: "Early learning (letters & numbers)" },
  { id: "stem-coding", label: "STEM & coding" },
  { id: "science-discovery", label: "Science discovery" },
  { id: "art-craft", label: "Art & craft" },
  { id: "music-rhythm", label: "Music & rhythm" },
  { id: "pretend-social", label: "Pretend & social play" },
  { id: "active-play", label: "Active outdoor play" },
  { id: "logic-strategy", label: "Logic & strategy" },
  { id: "sensory-calm", label: "Sensory & calm" },
] as const;
export type PurposeId = (typeof PURPOSES)[number]["id"];

/** Price filter presets (PKR). */
export const PRICE_BUCKETS = [
  { id: "u2", label: "Under Rs 2,000", min: 0, max: 1999 },
  { id: "2-5", label: "Rs 2,000 – 5,000", min: 2000, max: 4999 },
  { id: "5-10", label: "Rs 5,000 – 10,000", min: 5000, max: 9999 },
  { id: "10-20", label: "Rs 10,000 – 20,000", min: 10000, max: 19999 },
  { id: "o20", label: "Over Rs 20,000", min: 20000, max: 9_999_999 },
] as const;

/** Demo brands. These are fictional names so no real company is implied. */
export const BRANDS = [
  { id: "toytale", name: "ToyTale", note: "Our own wooden and story toys." },
  { id: "little-oak", name: "Little Oak", note: "Beechwood and Montessori-style play." },
  { id: "kiddo-labs", name: "Kiddo Labs", note: "Science and discovery kits." },
  { id: "tinker-co", name: "Tinker & Co.", note: "Building, robotics and engineering sets." },
  { id: "brightstart", name: "BrightStart", note: "Soft, easy-to-hold baby and toddler play." },
  { id: "playwright", name: "Playwright Games", note: "Board, card and puzzle games." },
  { id: "colorbox", name: "Colorbox Studio", note: "Art, craft and creative kits." },
  { id: "sunny-day", name: "Sunny Day", note: "Outdoor and sports play." },
  { id: "velocity", name: "Velocity RC", note: "Remote control cars, boats and drones." },
  { id: "storyland", name: "Storyland", note: "Dolls, figures and pretend play." },
  /** Toys by makers that have no brand of their own here. The real maker is part of the product name. */
  { id: "other", name: "Other brands", note: "Toys from other makers." },
] as const;
export type BrandId = (typeof BRANDS)[number]["id"];

/** Ready-made palettes for the illustrated products. */
export const PAL = {
  sunrise: { a: "#e3a53b", b: "#c8553d", c: "#8aab94" },
  ocean: { a: "#5a8cb3", b: "#e3a53b", c: "#c8553d" },
  forest: { a: "#3f6b57", b: "#f1b19c", c: "#e3a53b" },
  berry: { a: "#b5476b", b: "#8b7fc7", c: "#f5dc9a" },
  candy: { a: "#e8739a", b: "#6fc3bb", c: "#f5c76a" },
  primary: { a: "#d9503f", b: "#3d6fb8", c: "#f2b632" },
  lavender: { a: "#8b7fc7", b: "#e8a0b8", c: "#f5dc9a" },
  mint: { a: "#5fb39a", b: "#f1b9a0", c: "#f2c94c" },
  slate: { a: "#46689a", b: "#e3a53b", c: "#8aab94" },
  clay: { a: "#c8553d", b: "#8aab94", c: "#e3a53b" },
  sky: { a: "#6aa5cf", b: "#f08a6a", c: "#f2d36b" },
  moss: { a: "#7ea05a", b: "#e3a53b", c: "#c8553d" },
  sand: { a: "#d9ab70", b: "#5a8cb3", c: "#c8553d" },
} satisfies Record<string, Palette>;
export type PaletteName = keyof typeof PAL;
