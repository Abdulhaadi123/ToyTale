import type { ArtKind, Palette } from "@/components/product/art/kinds";
import { PAL } from "@/data/catalog/taxonomy";
import { HONESTY_NOTE, PRINCIPLES } from "@/data/brand";

/**
 * The words of the About page and its story mode. They describe how the shop thinks and what it looks for in a toy:
 * ideas and principles, never facts about the company or promises about what a child will learn.
 */

export const ABOUT_CHAPTERS = [
  "The idea",
  "The floor",
  "Together",
  "What a toy makes room for",
  "Three chapters of childhood",
  "How we choose",
  "A promise",
] as const;

export interface StoryFrame {
  id: string;
  /** background colour of the frame */
  bg: string;
  /** light text on a dark frame */
  dark?: boolean;
  kicker: string;
  title: string;
  text?: string;
  /** a list instead of a paragraph */
  lines?: string[];
  art?: { kind: ArtKind; palette: Palette };
  /** product ids shown as a row of pictures (the cover and the last frame) */
  photos?: string[];
  cta?: { label: string; href: string };
}

export const STORY_FRAMES: StoryFrame[] = [
  {
    id: "cover",
    bg: "#1b2742",
    dark: true,
    kicker: "ToyTale · Our story",
    title: "Every toy starts a story.",
    text: "Tap to turn the page. Hold to pause.",
    photos: ["rainbow-stacker", "sensory-cube", "wooden-rocket"],
  },
  {
    id: "idea",
    bg: "#f5dc9a",
    kicker: "Chapter 1 · The idea",
    title: "A toy is an opening line.",
    text: "It starts a sentence and trusts the child to finish it. The arch becomes a bridge, a bed for a bear, the moon.",
    art: { kind: "rings", palette: PAL.sunrise },
  },
  {
    id: "floor",
    bg: "#cfe0ee",
    kicker: "Chapter 2 · The floor",
    title: "The floor is the page.",
    text: "The rug is a launchpad. The sofa is the moon. Most of what we sell works with hands, not screens.",
    art: { kind: "train", palette: PAL.ocean },
  },
  {
    id: "together",
    bg: "#bcd3c2",
    kicker: "Chapter 3 · Together",
    title: "The grown-up gets a turn.",
    text: "The best play happens side by side. So we look for toys with room for two, and a reason to sit down.",
    art: { kind: "boardgame", palette: PAL.mint },
  },
  {
    id: "imagination",
    bg: "#f1c1b0",
    kicker: "A good toy makes room for · 1 of 4",
    title: "Imagination",
    text: "An open-ended toy leaves room for a child's own ideas, and nobody has to press a button to begin.",
    art: { kind: "castle", palette: PAL.clay },
    cta: { label: "Shop pretend play", href: "/category/pretend-play" },
  },
  {
    id: "learning",
    bg: "#cfe0ee",
    kicker: "A good toy makes room for · 2 of 4",
    title: "Learning",
    text: "Counting, cause and effect, how a circuit works: toys that turn big ideas into something a child can hold and try again.",
    art: { kind: "abacus", palette: PAL.sunrise },
    cta: { label: "Shop educational toys", href: "/category/educational-toys" },
  },
  {
    id: "creativity",
    bg: "#f5dc9a",
    kicker: "A good toy makes room for · 3 of 4",
    title: "Creativity",
    text: "Paint, clay, music and building all say the same thing: make something that was not there before.",
    art: { kind: "easel", palette: PAL.berry },
    cta: { label: "Shop creative toys", href: "/category/creative-art-toys" },
  },
  {
    id: "growing",
    bg: "#bcd3c2",
    kicker: "A good toy makes room for · 4 of 4",
    title: "Growing up",
    text: "Play is how children practise grasping, balancing, sharing and talking. We describe what a toy makes room for, and never promise outcomes.",
    art: { kind: "balancebike", palette: PAL.ocean },
    cta: { label: "Shop development toys", href: "/category/learning-development" },
  },
  {
    id: "choose",
    bg: "#1b2742",
    dark: true,
    kicker: "What we look for",
    title: "Four questions every toy has to answer.",
    lines: PRINCIPLES.map((p) => p.title),
  },
  {
    id: "promise",
    bg: "#1b2742",
    dark: true,
    kicker: "A promise about promises",
    title: "No badge we can't back up.",
    text: HONESTY_NOTE,
    photos: ["rainbow-stacker", "sensory-cube", "wooden-rocket"],
    cta: { label: "Shop the toys", href: "/shop" },
  },
];
