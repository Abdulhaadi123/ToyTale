/**
 * ToyTale catalog.
 *
 * Product names, slugs, age ranges and prices are carried over unchanged from the
 * original prototype catalog. Everything else is storytelling or a description of
 * what is visible in the product photographs.
 *
 * NOTE for the shop owner: certifications, safety standards, exact piece counts and
 * material sourcing are intentionally NOT claimed here. Add them to a toy only once
 * you hold the paperwork (see `verified` on each toy).
 */

export type AgeGroupId = "0-3" | "3-8" | "8+";
export type CurrencyCode = "USD" | "PKR";
export type ToyVariant =
  | "rainbow"
  | "cube"
  | "rocket"
  | "orbit"
  | "circuit"
  | "bot";
export type CardShape = "arch" | "squircle" | "pill" | "circle" | "ticket" | "blob";

export interface CharacterProfile {
  name: string;
  role: string;
  intro: string;
  catchphrase: string;
  likes: string;
  nemesis: string;
  /** 1–5 */
  traits: { label: string; value: number }[];
}

export interface PlayIdea {
  title: string;
  text: string;
}

/** A labelled point on the product photo (x / y are % of the image). */
export interface PhotoHotspot {
  label: string;
  note: string;
  x: number;
  y: number;
}

export interface ToyProduct {
  id: string;
  slug: string;
  no: string;
  name: string;
  tagline: string;
  ageGroup: AgeGroupId;
  ageLabel: string;
  priceUSD: number;
  pricePKR: number;
  image: string;
  material: string;
  piecesLabel: string;
  skills: string[];
  storyLine: string;
  playPrompt: string;
  /** strong colour for dots, bars, labels */
  accentHex: string;
  /** soft backdrop colour for shaped product frames */
  tintHex: string;
  variant: ToyVariant;
  shape: CardShape;
  /**
   * Where the toy sits in its square photograph (x / y in %) and how far the photo
   * can be zoomed so the toy fills its frame without exposing the photo's edges.
   */
  focus: { x: number; y: number; zoom: number };
  character: CharacterProfile;
  playIdeas: PlayIdea[];
  hotspots: PhotoHotspot[];
  /** Fill in only when you hold the documentation. Rendered on the toy page. */
  verified: { certifications: string[] };
}

export interface AgeChapter {
  id: AgeGroupId;
  number: string;
  collection: string;
  title: string;
  kicker: string;
  description: string;
  quote: string;
  accentHex: string;
  tintHex: string;
}

export const AGE_CHAPTERS: AgeChapter[] = [
  {
    id: "0-3",
    number: "01",
    collection: "The Littles",
    title: "Little hands, first wonder.",
    kicker: "Ages 0–3 · Touch, turn, tumble",
    description:
      "Before words arrive, curiosity lives in weight, grain and sound. These are toys for hands that are still working out what hands are for.",
    quote: "Every grasp is a question.",
    accentHex: "#3f6b57",
    tintHex: "#bcd3c2",
  },
  {
    id: "3-8",
    number: "02",
    collection: "The Builders",
    title: "Build. Launch. Orbit.",
    kicker: "Ages 3–8 · Stack, count, imagine",
    description:
      "The rug becomes a launchpad. The sofa becomes the moon. These toys hand over the opening line and then get out of the way.",
    quote: "What if we stack one more?",
    accentHex: "#c8553d",
    tintHex: "#f1c1b0",
  },
  {
    id: "8+",
    number: "03",
    collection: "The Inventors",
    title: "Wire it. Code it. Make it move.",
    kicker: "Ages 8+ · Switch, sequence, debug",
    description:
      "Curiosity gets serious in the best way. Close a circuit, light a bulb, teach a robot to follow a path you laid out with your own hands.",
    quote: "I didn't just play with it. I figured out how it thinks.",
    accentHex: "#4a7ca3",
    tintHex: "#cdd5e4",
  },
];

export const TOY_CATALOG: ToyProduct[] = [
  {
    id: "rainbow-stacker",
    slug: "pastel-horizon-rainbow-arch",
    no: "01",
    name: "Horizon Beechwood Rainbow",
    tagline: "A rainbow you can pick up.",
    ageGroup: "0-3",
    ageLabel: "6m – 3 yrs",
    priceUSD: 34,
    pricePKR: 9500,
    image: "/images/rainbow-stacker.jpg",
    material: "Beechwood, painted",
    piecesLabel: "5 nested arches",
    skills: ["Spatial sense", "Fine motor", "Balance"],
    storyLine:
      "Five smooth arches that nest into a quiet horizon — or stack upside down into bridges, tunnels and wobbling sculptures.",
    playPrompt: "Try balancing the smallest sage arch upside-down on top.",
    accentHex: "#c8553d",
    tintHex: "#f1c1b0",
    variant: "rainbow",
    shape: "arch",
    focus: { x: 49, y: 58, zoom: 1.28 },
    character: {
      name: "Bow",
      role: "The Calm One",
      intro:
        "Bow has never been in a hurry. Stack her, topple her, turn her into a tunnel — she waits, and she holds whatever shape you give her.",
      catchphrase: "No rush. I'll hold this.",
      likes: "Quiet mornings, being upside down, small hands.",
      nemesis: "Gravity (they're still negotiating).",
      traits: [
        { label: "Patience", value: 5 },
        { label: "Mischief", value: 2 },
        { label: "Bravery", value: 3 },
        { label: "Chattiness", value: 1 },
      ],
    },
    playIdeas: [
      {
        title: "The Tunnel",
        text: "Lay the two biggest arches side by side and roll a ball — or a small car — straight through.",
      },
      {
        title: "The Wobble Test",
        text: "Balance the smallest arch upside-down on the biggest. Count together until it falls.",
      },
      {
        title: "Colour Hunt",
        text: "Hold up one arch and send your explorer to find something the same colour.",
      },
    ],
    hotspots: [
      {
        label: "Natural grain",
        note: "The outer arch shows its wood grain at the edge, so every one looks a little different.",
        x: 22,
        y: 64,
      },
      {
        label: "Five nested arches",
        note: "Dusty blue, cream, mustard, terracotta and sage — each one sits inside the next.",
        x: 52,
        y: 47,
      },
      {
        label: "The smallest arch",
        note: "The sage one is the star of the balancing game.",
        x: 56,
        y: 70,
      },
    ],
    verified: { certifications: [] },
  },
  {
    id: "sensory-cube",
    slug: "montessori-discovery-cube",
    no: "02",
    name: "Tactile Discovery Cube",
    tagline: "Something to turn on every side.",
    ageGroup: "0-3",
    ageLabel: "9m – 3 yrs",
    priceUSD: 42,
    pricePKR: 11800,
    image: "/images/sensory-cube.jpg",
    material: "Beechwood & cotton fabric",
    piecesLabel: "Gears, beads, loops & a mirror",
    skills: ["Tactile touch", "Hand-eye", "Deep focus"],
    storyLine:
      "Turn pastel wooden gears, tug fabric loops, slide wooden beads along their rods. A cube that never quite finishes being explored.",
    playPrompt: "Spin one gear slowly together and count each wooden click.",
    accentHex: "#d8921f",
    tintHex: "#f5dc9a",
    variant: "cube",
    shape: "squircle",
    focus: { x: 51, y: 53, zoom: 1.1 },
    character: {
      name: "Cubby",
      role: "The Fidgeter",
      intro:
        "Cubby can't sit still, and that's the whole idea. Every side has something to turn, tug, slide or peek into.",
      catchphrase: "Click. Click. Again!",
      likes: "Gears, loops, a really good game of peekaboo.",
      nemesis: "Boredom, obviously.",
      traits: [
        { label: "Patience", value: 2 },
        { label: "Mischief", value: 4 },
        { label: "Bravery", value: 3 },
        { label: "Chattiness", value: 3 },
      ],
    },
    playIdeas: [
      {
        title: "Gear Symphony",
        text: "Spin each gear in turn. Can you hear the difference between the clicks?",
      },
      {
        title: "Peekaboo Mirror",
        text: "The little mirror in its wooden ring is made for peekaboo. Hide, appear, repeat.",
      },
      {
        title: "Loop Hunt",
        text: "Ask for the mustard loop, then the sage one, then the pink. Let them pull each one.",
      },
    ],
    hotspots: [
      {
        label: "Four chunky gears",
        note: "Pastel gears with wooden pegs. They turn, and your child decides how fast.",
        x: 30,
        y: 62,
      },
      {
        label: "Beads and shapes",
        note: "Wooden beads and little shapes on cords, set into the side of the cube.",
        x: 76,
        y: 58,
      },
      {
        label: "Cotton top, three loops",
        note: "A quilted top with mustard, sage and rose fabric loops to pull.",
        x: 42,
        y: 25,
      },
      {
        label: "Mirror in a ring",
        note: "A small round mirror framed in wood. Peekaboo, solved.",
        x: 68,
        y: 22,
      },
    ],
    verified: { certifications: [] },
  },
  {
    id: "wooden-rocket",
    slug: "magnetic-starbound-rocket",
    no: "03",
    name: "Starbound Magnetic Rocket",
    tagline: "T-minus five.",
    ageGroup: "3-8",
    ageLabel: "3 – 8 yrs",
    priceUSD: 48,
    pricePKR: 13500,
    image: "/images/wooden-rocket.jpg",
    material: "Beechwood, painted",
    piecesLabel: "5 stacking stages + a peg astronaut",
    skills: ["Storytelling", "Sequencing", "Assembly"],
    storyLine:
      "A rocket that comes apart stage by stage, plus a peg astronaut named Pip who is not entirely sure about this plan.",
    playPrompt: "Count down from five and separate the terracotta booster stage.",
    accentHex: "#1b2742",
    tintHex: "#a9cade",
    variant: "rocket",
    shape: "pill",
    focus: { x: 52, y: 52, zoom: 1.1 },
    character: {
      name: "Nova",
      role: "The Dreamer",
      intro:
        "Nova counts down from five and never once doubts it'll fly. Pip, the peg astronaut, has doubts — but he comes along anyway.",
      catchphrase: "Five… four… three…",
      likes: "Launches, countdowns, the floor at night.",
      nemesis: "The ceiling (for now).",
      traits: [
        { label: "Patience", value: 2 },
        { label: "Mischief", value: 3 },
        { label: "Bravery", value: 5 },
        { label: "Chattiness", value: 4 },
      ],
    },
    playIdeas: [
      {
        title: "T-Minus Five",
        text: "Stack from the base up, count down together, then lift the stages off one by one.",
      },
      {
        title: "Pip's Mission",
        text: "Hide Pip somewhere in the room. Nova has to find him before bedtime.",
      },
      {
        title: "Wrong-Order Rocket",
        text: "Restack the stages in a new order. What does the new rocket do?",
      },
    ],
    hotspots: [
      {
        label: "Nose cone",
        note: "A natural wood tip with a terracotta point, like a very large pencil.",
        x: 50,
        y: 22,
      },
      {
        label: "Porthole",
        note: "A terracotta ring painted on the wood stage. Someone is definitely looking out of it.",
        x: 50,
        y: 61,
      },
      {
        label: "Three fins",
        note: "Wooden fins fan out at the base so Nova stands up straight.",
        x: 37,
        y: 80,
      },
      {
        label: "Pip, the peg astronaut",
        note: "A little wooden astronaut with a painted helmet and a doubtful expression.",
        x: 70,
        y: 78,
      },
    ],
    verified: { certifications: [] },
  },
  {
    id: "solar-puzzle",
    slug: "cosmos-orbit-planet-board",
    no: "04",
    name: "Cosmos Wooden Orbit Board",
    tagline: "A solar system with a handle.",
    ageGroup: "3-8",
    ageLabel: "3 – 8 yrs",
    priceUSD: 39,
    pricePKR: 10900,
    image: "/images/solar-puzzle.jpg",
    material: "Hardwood, painted",
    piecesLabel: "9 painted spheres + carved tray",
    skills: ["Astronomy", "Memory", "Pattern logic"],
    storyLine:
      "Painted wooden spheres sit in concentric carved grooves, turning bedtime curiosity into tactile astronomy.",
    playPrompt: "Hide one planet and challenge them to spot the empty orbit.",
    accentHex: "#3f6b57",
    tintHex: "#bcd3c2",
    variant: "orbit",
    shape: "circle",
    focus: { x: 50, y: 52, zoom: 1.05 },
    character: {
      name: "Sol",
      role: "The Quiet Genius",
      intro:
        "Sol sits in the middle and lets everyone else go around. It isn't shyness. It's gravity, the story version.",
      catchphrase: "Everything goes around something.",
      likes: "Bedtime, patterns, being the centre of attention by accident.",
      nemesis: "Anyone who puts Saturn back in the wrong groove.",
      traits: [
        { label: "Patience", value: 4 },
        { label: "Mischief", value: 1 },
        { label: "Bravery", value: 2 },
        { label: "Chattiness", value: 3 },
      ],
    },
    playIdeas: [
      {
        title: "The Empty Orbit",
        text: "Close your eyes while a grown-up hides one sphere. Which groove is empty when you look again?",
      },
      {
        title: "Bedtime Tour",
        text: "Place each sphere in its groove and say its name out loud. Ask which one wears a ring.",
      },
      {
        title: "Swap Shop",
        text: "Put two spheres in each other's grooves. Does it look right? Why not?",
      },
    ],
    hotspots: [
      {
        label: "The golden sun",
        note: "The biggest sphere sits in the middle of the board. Everything else orbits it.",
        x: 50,
        y: 42,
      },
      {
        label: "A blue-green world",
        note: "One sphere has painted continents. Can you find it?",
        x: 47,
        y: 28,
      },
      {
        label: "The ringed planet",
        note: "A blue sphere wearing a gold ring.",
        x: 57,
        y: 62,
      },
      {
        label: "Carved orbits",
        note: "Concentric grooves are routed into the wood, so each sphere has its own path.",
        x: 28,
        y: 52,
      },
    ],
    verified: { certifications: [] },
  },
  {
    id: "circuit-lab",
    slug: "snapspark-circuit-workbench",
    no: "05",
    name: "SnapSpark Circuit Console",
    tagline: "Close the loop. Light the bulb.",
    ageGroup: "8+",
    ageLabel: "8 – 14 yrs",
    priceUSD: 54,
    pricePKR: 15100,
    image: "/images/circuit-lab.jpg",
    material: "Beechwood base, brass nuts",
    piecesLabel: "Snap-together modules on wooden bases",
    skills: ["Circuits", "Series & parallel", "Prototyping"],
    storyLine:
      "A battery, a switch, a button, a bulb and a fan, joined by brass nuts on wooden blocks. Complete the loop and the lights come on.",
    playPrompt: "Wire it so the bulb and the fan work at the same time.",
    accentHex: "#4a7ca3",
    tintHex: "#cdd5e4",
    variant: "circuit",
    shape: "ticket",
    focus: { x: 50, y: 55, zoom: 1.12 },
    character: {
      name: "Volt",
      role: "The Show-off",
      intro:
        "Volt lights up when you get it right and sits stubbornly dark when you don't. It's honest like that.",
      catchphrase: "Flip the switch. Go on.",
      likes: "Closed loops, big reactions, a spinning fan.",
      nemesis: "Loose connections.",
      traits: [
        { label: "Patience", value: 2 },
        { label: "Mischief", value: 5 },
        { label: "Bravery", value: 4 },
        { label: "Chattiness", value: 3 },
      ],
    },
    playIdeas: [
      {
        title: "Break the Loop",
        text: "Take one module out of the chain. What goes dark? What keeps going?",
      },
      {
        title: "Switch Detective",
        text: "Guess what will happen before you flip the switch. Keep score.",
      },
      {
        title: "Shuffle the Order",
        text: "Rearrange the modules. In a simple loop, does the order change anything?",
      },
    ],
    hotspots: [
      {
        label: "Battery block",
        note: "The terracotta block with two brass studs is where the power starts.",
        x: 22,
        y: 46,
      },
      {
        label: "The switch",
        note: "A sage lever. Open or closed — it's the whole plot.",
        x: 36,
        y: 52,
      },
      {
        label: "A warm bulb",
        note: "A frosted dome that glows amber when the loop is closed.",
        x: 61,
        y: 52,
      },
      {
        label: "Fan",
        note: "Mustard and blue blades that spin when the current gets there.",
        x: 82,
        y: 44,
      },
    ],
    verified: { certifications: [] },
  },
  {
    id: "coding-bot",
    slug: "tactilebot-screen-free-coder",
    no: "06",
    name: "TactileBot Wood Coder",
    tagline: "Program it with your hands.",
    ageGroup: "8+",
    ageLabel: "8 – 12 yrs",
    priceUSD: 79,
    pricePKR: 22100,
    image: "/images/coding-bot.jpg",
    material: "Beechwood shell, wooden command tiles",
    piecesLabel: "Bot + wooden command tiles",
    skills: ["Algorithms", "Sequencing", "Debugging"],
    storyLine:
      "Lay wooden arrow and loop tiles across the floor, press go, and watch the bot follow your program in real life.",
    playPrompt: "Build a tape maze on the rug and debug the shortest path.",
    accentHex: "#98382a",
    tintHex: "#e8b29c",
    variant: "bot",
    shape: "blob",
    focus: { x: 55, y: 55, zoom: 1.0 },
    character: {
      name: "Rollo",
      role: "The Literal One",
      intro:
        "Rollo does exactly what you tell it. Exactly. That's the lesson, and also the comedy.",
      catchphrase: "Instructions received. Probably.",
      likes: "Straight lines, tape mazes, loops.",
      nemesis: "The word “obviously”.",
      traits: [
        { label: "Patience", value: 4 },
        { label: "Mischief", value: 3 },
        { label: "Bravery", value: 3 },
        { label: "Chattiness", value: 2 },
      ],
    },
    playIdeas: [
      {
        title: "Tape Maze",
        text: "Stick masking tape down as walls, then plan a path before you lay a single tile.",
      },
      {
        title: "Bug Hunt",
        text: "Give a friend a program with one deliberate mistake. Their job: find the bug.",
      },
      {
        title: "Loop It",
        text: "Replace three identical steps with one loop tile. Same journey, shorter program.",
      },
    ],
    hotspots: [
      {
        label: "Amber eyes",
        note: "Two warm lights glow behind a dark visor. Rollo is always listening.",
        x: 34,
        y: 44,
      },
      {
        label: "Three buttons",
        note: "Small round buttons on top, ready for the first command.",
        x: 40,
        y: 29,
      },
      {
        label: "Tread wheels",
        note: "Black rubber tread around wooden hubs.",
        x: 53,
        y: 66,
      },
      {
        label: "Command tiles",
        note: "Wooden tiles marked with arrows and a loop. This is the code.",
        x: 77,
        y: 76,
      },
    ],
    verified: { certifications: [] },
  },
];

export const toyById = (id: string): ToyProduct | undefined =>
  TOY_CATALOG.find((t) => t.id === id);

export const toyBySlug = (slug: string): ToyProduct | undefined =>
  TOY_CATALOG.find((t) => t.slug === slug);

export const toysByAge = (age: AgeGroupId): ToyProduct[] =>
  TOY_CATALOG.filter((t) => t.ageGroup === age);

export const chapterById = (id: AgeGroupId): AgeChapter =>
  AGE_CHAPTERS.find((c) => c.id === id) ?? AGE_CHAPTERS[0];

/** The toy that comes after `id` in the catalog (wraps around). */
export function neighbourToys(id: string): { prev: ToyProduct; next: ToyProduct } {
  const i = TOY_CATALOG.findIndex((t) => t.id === id);
  const prev = TOY_CATALOG[(i - 1 + TOY_CATALOG.length) % TOY_CATALOG.length];
  const next = TOY_CATALOG[(i + 1) % TOY_CATALOG.length];
  return { prev, next };
}
