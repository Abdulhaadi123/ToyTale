import { PAGE_LABELS } from "./nav";
import { SOCIAL_IDS, type SocialId, type StoreSettings } from "./settings";

/**
 * Brand-level content: story principles and the names of the social networks.
 *
 * The shop's own profile addresses are not kept here: the owner pastes them in the admin (Settings, "Social
 * profiles") and they appear in the footer and the menu. An empty address shows nothing, so the site never points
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
  id: SocialId;
  label: string;
  url: string;
}

export const SOCIAL_LABELS: Record<SocialId, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  pinterest: "Pinterest",
};

/** The profiles the owner has filled in, in a fixed order. */
export function socialLinks(settings: Pick<StoreSettings, "social">): SocialLink[] {
  return SOCIAL_IDS.filter((id) => settings.social?.[id]).map((id) => ({ id, label: SOCIAL_LABELS[id], url: settings.social[id] }));
}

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
