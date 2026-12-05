import type { ArtKind, Palette } from "@/components/product/art/kinds";
import { PAL, type PaletteName } from "./taxonomy";

/** A collection as it is stored: plain words and names, so it can be saved in the database and edited in the admin. */
export interface CollectionDef {
  id: string;
  name: string;
  /** a short label above the name, for example "Ages 0–3" */
  kicker: string;
  blurb: string;
  /** an optional line that ties the collection to the ToyTale story */
  storyLine: string;
  tint: string;
  art: ArtKind;
  /** the name of the colour set of the picture (see PAL) */
  pal: PaletteName;
  productIds: string[];
}

/** A collection as the pages use it: the stored form plus the colours of its palette. */
export interface Collection extends CollectionDef {
  palette: Palette;
}

export const withCollectionPalette = (def: CollectionDef): Collection => ({ ...def, palette: PAL[def.pal] ?? PAL.sunrise });

export const DEFAULT_COLLECTION_DEFS: CollectionDef[] = [
  {
    id: "the-littles", name: "The Littles", kicker: "Ages 0–3",
    blurb: "First textures, first stacks and first sounds, for hands that are still working out what hands are for.",
    storyLine: "Chapter 03 of the story: every grasp is a question.",
    tint: "#bcd3c2", art: "rings", pal: "mint",
    productIds: ["rainbow-stacker", "sensory-cube", "soft-stack-rings", "cloud-rattle-set", "wooden-shape-sorter", "chunky-peg-puzzle", "nesting-stacking-cups", "rainbow-xylophone", "animal-rollers"],
  },
  {
    id: "the-builders", name: "The Builders", kicker: "Ages 3–8",
    blurb: "Stack, launch and orbit. Open-ended toys that hand over the first line and then get out of the way.",
    storyLine: "Chapter 03 of the story: what if we stack one more?",
    tint: "#f1c1b0", art: "blocks", pal: "primary",
    productIds: ["wooden-rocket", "alphabet-blocks", "wooden-train-set", "marble-run", "magnetic-tiles-60", "construction-site-set", "castle-planks-set", "solar-puzzle"],
  },
  {
    id: "the-inventors", name: "The Inventors", kicker: "Ages 8+",
    blurb: "Wire it, code it, make it move. Kits for curious minds who want to know how things work.",
    storyLine: "Chapter 03 of the story: I figured out how it thinks.",
    tint: "#cdd5e4", art: "gears", pal: "ocean",
    productIds: ["circuit-lab", "coding-bot", "solar-rover", "first-microscope-set", "gear-builder-lab", "hydraulic-robot-arm", "windmill-energy-kit", "mini-stunt-drone"],
  },
  {
    id: "birthday-gift-guide", name: "Birthday Gift Guide", kicker: "Gifts, wrapped and ready",
    blurb: "Gift sets and standout presents for every age, from a newborn welcome box to a first drum kit.",
    storyLine: "A good gift is a first line. Someone else writes the rest.",
    tint: "#f1d6e1", art: "giftbox", pal: "berry",
    productIds: ["newborn-welcome-gift-box", "little-scientist-gift-set", "builders-birthday-bundle", "creative-artist-hamper", "wooden-heirloom-gift-set", "tabletop-easel-studio", "kids-ukulele", "balance-bike-12"],
  },
  {
    id: "montessori-at-home", name: "Montessori at Home", kicker: "Calm, hands-on play",
    blurb: "A small shelf of simple materials that invite a child to choose, concentrate and finish.",
    storyLine: "Fewer toys, deeper play.",
    tint: "#d5e4d6", art: "stackcubes", pal: "forest",
    productIds: ["graduated-tower-cubes", "busy-board-latches", "sandpaper-letters-tray", "lacing-beads", "wooden-shape-sorter", "beechwood-abacus", "rainbow-stacker", "urdu-alphabet-tiles"],
  },
  {
    id: "screen-free-weekend", name: "Screen-Free Weekend", kicker: "Games and puzzles",
    blurb: "Board games, puzzles and brain-teasers for a rainy afternoon with the whole family.",
    storyLine: "The floor is the page. Switch off and turn the page.",
    tint: "#ecd9ea", art: "boardgame", pal: "lavender",
    productIds: ["race-to-the-moon", "memory-match-animals", "chess-checkers-set", "count-and-capture-cards", "tangram-challenge-tin", "word-builders-tiles", "world-map-floor-puzzle", "magnetic-tiles-60"],
  },
  {
    id: "back-to-school-learning", name: "Back to School Learning", kicker: "Letters, numbers and time",
    blurb: "Playful practice for the skills that school builds on: letters, numbers, telling time and talking about feelings.",
    storyLine: "Learning that feels like play is learning that sticks.",
    tint: "#f5dc9a", art: "abacus", pal: "sunrise",
    productIds: ["first-100-words-cards", "tell-time-clock", "alphabet-phonics-kit", "numbers-counting-kit", "math-balance-scale", "time-and-money-kit", "urdu-alphabet-tiles", "feelings-faces-cards"],
  },
];

/** The collections that come with the shop. The live list (with the owner's changes) is on the catalog: `catalog.collections`. */
export const DEFAULT_COLLECTIONS: Collection[] = DEFAULT_COLLECTION_DEFS.map(withCollectionPalette);
