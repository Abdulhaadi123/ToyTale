/**
 * Brand-level content: navigation, principles, social links.
 *
 * Social links are deliberately EMPTY. Paste your real profile URLs here and the
 * chips in the footer / finale turn into live links. Until then they render as
 * "soon" so the site never points visitors at a wrong account.
 */

export const BRAND = {
  name: "ToyTale",
  tagline: "Toys that start the story.",
  description:
    "ToyTale is an interactive storybook shop for wooden, tactile, screen-free toys — from a baby's first grasp to a ten-year-old's first circuit. Meet the characters, play with the toys, then drag your favourites into the Toy Box.",
  ageRange: "Ages 0–14",
  /** Used for absolute URLs (sitemap, Open Graph). Set NEXT_PUBLIC_SITE_URL in production. */
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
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

export interface NavItem {
  href: string;
  label: string;
  blurb: string;
  num: string;
  toyId: string;
}

export const NAV_PRIMARY: NavItem[] = [
  {
    href: "/toys",
    label: "The Shelf",
    blurb: "Every toy, laid out on the floor.",
    num: "01",
    toyId: "rainbow-stacker",
  },
  {
    href: "/characters",
    label: "The Cast",
    blurb: "Six toys, six personalities.",
    num: "02",
    toyId: "coding-bot",
  },
  {
    href: "/world",
    label: "Play Room",
    blurb: "Touch everything. Nothing breaks.",
    num: "03",
    toyId: "wooden-rocket",
  },
  {
    href: "/our-story",
    label: "Our Story",
    blurb: "Why every toy needs a first line.",
    num: "04",
    toyId: "sensory-cube",
  },
  {
    href: "/stories",
    label: "Stories",
    blurb: "Play ideas and tall tales.",
    num: "05",
    toyId: "solar-puzzle",
  },
  {
    href: "/gallery",
    label: "Picture Book",
    blurb: "Tap through the toys, story-style.",
    num: "06",
    toyId: "circuit-lab",
  },
];

export const NAV_SECONDARY: { href: string; label: string }[] = [
  { href: "/faq", label: "Questions" },
  { href: "/contact", label: "Say hello" },
];

/** Human page names, used by the header and the page-turn transition. */
export const PAGE_NAMES: Record<string, string> = {
  "/": "The Story",
  "/toys": "The Shelf",
  "/characters": "The Cast",
  "/world": "Play Room",
  "/our-story": "Our Story",
  "/stories": "Stories",
  "/gallery": "Picture Book",
  "/faq": "Questions",
  "/contact": "Say hello",
};

export function pageNameFor(pathname: string): string {
  if (PAGE_NAMES[pathname]) return PAGE_NAMES[pathname];
  if (pathname.startsWith("/toys/")) return "The Shelf";
  if (pathname.startsWith("/stories/")) return "Stories";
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
