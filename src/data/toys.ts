export type AgeGroupId = "0-3" | "3-8" | "8+";

export type CurrencyCode = "USD" | "PKR";

export interface ToyProduct {
  id: string;
  slug: string;
  name: string;
  edition: string;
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
  accentHex: string;
  toy3DVariant: "stacker" | "cube" | "rocket" | "orbit" | "bot";
}

export interface StoryChapter {
  id: AgeGroupId;
  chapterNumber: string;
  watermarkWord: string;
  title: string;
  kicker: string;
  description: string;
  milestoneQuote: string;
  accentHex: string;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: "0-3",
    chapterNumber: "01",
    watermarkWord: "SENSORY",
    title: "Little Hands, First Wonder.",
    kicker: "AGES 0–3 · MONTESSORI & TACTILE DISCOVERY",
    description:
      "Before words arrive, curiosity lives in weight, grain, and sound. Five nested beechwood arches and a six-sided discovery cube turn quiet carpet time into first spatial breakthroughs.",
    milestoneQuote: "Every grasp wires a new curiosity.",
    accentHex: "#5C8D73",
  },
  {
    id: "3-8",
    chapterNumber: "02",
    watermarkWord: "IMAGINE",
    title: "Build. Launch. Orbit.",
    kicker: "AGES 3–8 · WOODEN STEM & STORY WORLDS",
    description:
      "The living room rug becomes a launchpad. Magnetic rocket stages snap together for five-second countdowns while carved wooden planets bring our solar neighborhood down to floor level.",
    milestoneQuote: "What happens if we stack one stage higher?",
    accentHex: "#D96B43",
  },
  {
    id: "8+",
    chapterNumber: "03",
    watermarkWord: "INVENT",
    title: "Wire. Code. Make It Move.",
    kicker: "AGES 8+ · SCREEN-FREE ROBOTICS & CIRCUITS",
    description:
      "Curiosity becomes real engineering. Kids wire amber light beacons on wooden circuit consoles and sequence physical command tiles to steer a programmable beechwood robot—without a single tablet.",
    milestoneQuote: "I didn’t just play with it—I built how it thinks.",
    accentHex: "#4F86F7",
  },
];

export const TOY_CATALOG: ToyProduct[] = [
  {
    id: "rainbow-stacker",
    slug: "pastel-horizon-rainbow-arch",
    name: "Horizon Beechwood Rainbow",
    edition: "Montessori Edition · 01",
    ageGroup: "0-3",
    ageLabel: "6m – 3 yrs",
    priceUSD: 34,
    pricePKR: 9500,
    image: "/images/rainbow-stacker.jpg",
    material: "FSC European Beechwood",
    piecesLabel: "5 Nested Arches",
    skills: ["Spatial Sense", "Fine Motor", "Balance"],
    storyLine:
      "Five smooth pastel arches designed to nest into a quiet horizon—or stack upside down into bridges, tunnels, and balancing sculptures.",
    playPrompt: "Try balancing the smallest sage arch inverted on top.",
    accentHex: "#5C8D73",
    toy3DVariant: "stacker",
  },
  {
    id: "sensory-cube",
    slug: "montessori-discovery-cube",
    name: "Tactile Discovery Cube",
    edition: "Montessori Edition · 02",
    ageGroup: "0-3",
    ageLabel: "9m – 3 yrs",
    priceUSD: 42,
    pricePKR: 11800,
    image: "/images/sensory-cube.jpg",
    material: "Beechwood & Organic Cotton",
    piecesLabel: "6 Interactive Faces",
    skills: ["Tactile Touch", "Hand-Eye", "Deep Focus"],
    storyLine:
      "Turn pastel wooden gears, tug woven cotton loops, and slide geometric wooden beads sized naturally for early toddler grip.",
    playPrompt: "Spin one gear slowly together and count each wooden click.",
    accentHex: "#6D9C82",
    toy3DVariant: "cube",
  },
  {
    id: "wooden-rocket",
    slug: "magnetic-starbound-rocket",
    name: "Starbound Magnetic Rocket",
    edition: "Wooden STEM · 03",
    ageGroup: "3-8",
    ageLabel: "3 – 8 yrs",
    priceUSD: 48,
    pricePKR: 13500,
    image: "/images/wooden-rocket.jpg",
    material: "Beechwood & Enclosed Magnets",
    piecesLabel: "6 Magnetic Stages",
    skills: ["Storytelling", "Magnetism", "Assembly"],
    storyLine:
      "Four magnetic timber stages snap cleanly into launch formation alongside a peg astronaut—built to separate mid-flight and re-dock.",
    playPrompt: "Count down from five and separate the terracotta booster stage.",
    accentHex: "#D96B43",
    toy3DVariant: "rocket",
  },
  {
    id: "solar-puzzle",
    slug: "cosmos-orbit-planet-board",
    name: "Cosmos Wooden Orbit Board",
    edition: "Wooden STEM · 04",
    ageGroup: "3-8",
    ageLabel: "3 – 8 yrs",
    priceUSD: 39,
    pricePKR: 10900,
    image: "/images/solar-puzzle.jpg",
    material: "Solid Hardwood & Soy Pigments",
    piecesLabel: "10 Spheres + Carved Tray",
    skills: ["Astronomy", "Memory", "Pattern Logic"],
    storyLine:
      "Hand-painted planetary spheres glide through concentric carved wood grooves, turning bedtime curiosity into tactile astronomy.",
    playPrompt: "Hide one planet and challenge them to spot the empty orbit.",
    accentHex: "#3C73B8",
    toy3DVariant: "orbit",
  },
  {
    id: "circuit-lab",
    slug: "snapspark-circuit-workbench",
    name: "SnapSpark Circuit Console",
    edition: "Engineering Lab · 05",
    ageGroup: "8+",
    ageLabel: "8 – 14 yrs",
    priceUSD: 54,
    pricePKR: 15100,
    image: "/images/circuit-lab.jpg",
    material: "Beech Base & Low-Voltage Brass",
    piecesLabel: "24 Snap Modules",
    skills: ["Circuits", "Series & Parallel", "Prototyping"],
    storyLine:
      "Chunky toggle switches connect brass-nut blocks on solid wood—illuminating the warm amber beacon and spinning the turbine fan.",
    playPrompt: "Wire the toggle so both beacon and turbine trigger at once.",
    accentHex: "#E08E26",
    toy3DVariant: "cube",
  },
  {
    id: "coding-bot",
    slug: "tactilebot-screen-free-coder",
    name: "TactileBot Wood Coder",
    edition: "Engineering Lab · 06",
    ageGroup: "8+",
    ageLabel: "8 – 12 yrs",
    priceUSD: 79,
    pricePKR: 22100,
    image: "/images/coding-bot.jpg",
    material: "Beechwood Shell & Logic Tiles",
    piecesLabel: "Bot + 24 Command Tiles",
    skills: ["Algorithms", "Sequencing", "Debugging"],
    storyLine:
      "Arrange physical wooden Forward, Turn, and Loop tiles across the floor—press Go and watch TactileBot execute your program IRL.",
    playPrompt: "Build a tape maze on the rug and debug the shortest path.",
    accentHex: "#3C8D7E",
    toy3DVariant: "bot",
  },
];
