import { PAGE_LABELS } from "./nav";

/**
 * Brand-level content: story principles and social links.
 *
 * Social links are deliberately EMPTY. Paste your real profile URLs here and they appear
 * in the footer and the menu. Until then nothing is shown, so the site never points
 * visitors at a wrong account.
 */

export const BRAND = {
  name: "ToyTale",
  tagline: "Toys that start the story.",
  description:
    "ToyTale is an online toy store in Pakistan for educational, STEM, Montessori and wooden toys, from a baby's first rattle to a teenager's first robot. Cash on delivery across Pakistan.",
  ageRange: "Ages 0–14",
} as const;

export interface SocialLink {
  id: "instagram" | "tiktok" | "youtube" | "pinterest";
  label: string;
  url: string | null;
}

export const SOCIALS: SocialLink[] = [
  { id: "instagram", label: "Instagram", url: null },
  { id: "tiktok", label: "TikTok", url: null },
  { id: "youtube", label: "YouTube", url: null },
  { id: "pinterest", label: "Pinterest", url: null },
];

export function pageNameFor(pathname: string): string {
  if (PAGE_LABELS[pathname]) return PAGE_LABELS[pathname];
  if (pathname.startsWith("/stories/")) return "Stories";
  if (pathname.startsWith("/product/")) return "The Shop";
  return "ToyTale";
}

/** What we look for in a toy. These are curation principles, not product claims. */
export const PRINCIPLES = [
  {
    n: "01",
    title: "It starts a story. It doesn't finish one.",
    text: "A toy that talks, flashes and sings the whole plot leaves the child in the audience. We look for toys with a first line and a blank page after it.",
  },
  {
    n: "02",
    title: "It's good for the grown-up on the floor too.",
    text: "The best play happens side by side. If a toy makes a grown-up want to sit down and have a go, it's on the shelf.",
  },
  {
    n: "03",
    title: "It still makes sense when the novelty fades.",
    text: "A stack of arches is a bridge today and a bed for a bear tomorrow. We want toys that keep finding new jobs.",
  },
  {
    n: "04",
    title: "It tells you honestly what it is.",
    text: "Ages are guidance, materials are listed plainly, and we only show a safety or quality badge when we can back it up.",
  },
] as const;

export const HONESTY_NOTE =
  "Certifications, test reports and safety marks will appear on a toy's page the day we hold the paperwork, and not a day before.";

export const MARQUEE_WORDS = [
  "Open-ended",
  "Hands-on",
  "Screen-free",
  "Grown-up friendly",
  "First lines",
  "Blank pages",
];
