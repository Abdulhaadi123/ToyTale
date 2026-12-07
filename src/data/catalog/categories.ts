import type { ArtKind, Palette } from "@/components/product/art/kinds";
import { PAL } from "./taxonomy";

export const CATEGORY_IDS = [
  "educational-toys", "stem-toys", "science-kits", "building-blocks", "wooden-toys",
  "montessori-toys", "puzzle-games", "board-games", "creative-art-toys", "learning-development",
  "baby-toddler", "preschool-toys", "remote-control-toys", "dolls-action-figures",
  "outdoor-sports", "musical-toys", "pretend-play", "sensory-toys", "kids-learning-kits",
  "gifts-collections",
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface Category {
  id: CategoryId;
  name: string;
  /** one line for tiles and menus */
  blurb: string;
  /** a short buying guide shown on the category page (also useful for SEO) */
  guide: [string, string];
  art: ArtKind;
  palette: Palette;
  /** stage colour behind the art */
  tint: string;
}

export const CATEGORIES: Category[] = [
  {
    id: "educational-toys", name: "Educational Toys", art: "abacus", palette: PAL.sunrise, tint: "#f5dc9a",
    blurb: "Counting, letters, time and first ideas, learned through play.",
    guide: [
      "Educational toys work best when they feel like play first. Look for toys with more than one way to use them, so a child can come back to the same toy at three, five and seven.",
      "Start from what your child is curious about right now: letters, numbers, how things work or how the world looks. Then pick the toy that lets them try it with their hands.",
    ],
  },
  {
    id: "stem-toys", name: "STEM Toys", art: "gears", palette: PAL.ocean, tint: "#cfe0ee",
    blurb: "Gears, circuits and code for young engineers.",
    guide: [
      "STEM toys turn big ideas such as force, energy and logic into something you can hold. The best ones let a child test a guess and see what happens.",
      "For ages 4–7 choose open-ended building and simple machines. From 8, circuits, robotics and bigger engineering challenges start to feel rewarding.",
    ],
  },
  {
    id: "science-kits", name: "Science Kits", art: "microscope", palette: PAL.mint, tint: "#d3ecdf",
    blurb: "Experiments, microscopes and discovery sets.",
    guide: [
      "A good science kit has clear steps, a few real tools and room to ask what if. Many are best done side by side with a grown-up.",
      "Check the age guidance on each kit, since some experiments use small parts or need adult help with liquids and heat.",
    ],
  },
  {
    id: "building-blocks", name: "Building Blocks", art: "bricks", palette: PAL.primary, tint: "#f7d9cf",
    blurb: "Bricks, planks, magnetic tiles and chunky foam blocks.",
    guide: [
      "Blocks are the original open-ended toy. They grow with a child, from knocking a tower over to planning a castle with a working drawbridge.",
      "Pick chunky foam or wood for little hands, interlocking bricks for detail work, and magnetic tiles for quick, satisfying builds.",
    ],
  },
  {
    id: "wooden-toys", name: "Wooden Toys", art: "blocks", palette: PAL.sand, tint: "#f3dfc2",
    blurb: "Beechwood classics built to be passed on.",
    guide: [
      "Wooden toys have weight, grain and a satisfying knock. They tend to be simple, which leaves more room for a child's imagination.",
      "Wipe wooden toys with a lightly damp cloth and dry them straight away. Keep them away from standing water and strong heat.",
    ],
  },
  {
    id: "montessori-toys", name: "Montessori Toys", art: "stackcubes", palette: PAL.forest, tint: "#d5e4d6",
    blurb: "Calm, hands-on materials that build independence.",
    guide: [
      "Montessori-style toys are simple, real-feeling and made for one clear job, such as threading, sorting, pouring or matching.",
      "Offer a few at a time on a low shelf. Fewer, well-chosen toys usually mean deeper, longer play.",
    ],
  },
  {
    id: "puzzle-games", name: "Puzzle Games", art: "jigsaw", palette: PAL.candy, tint: "#f9d9e3",
    blurb: "Jigsaws, peg puzzles, mazes and brain teasers.",
    guide: [
      "Puzzles teach patience in the nicest way: there is always a next piece to try. Match the piece count to your child's age, and level up when it starts to feel easy.",
      "Chunky peg puzzles suit toddlers, 24 to 60 piece jigsaws suit preschoolers, and logic puzzles take over from around eight.",
    ],
  },
  {
    id: "board-games", name: "Board Games", art: "boardgame", palette: PAL.berry, tint: "#ecd9ea",
    blurb: "Family games for turns, tactics and giggles.",
    guide: [
      "Board games are a screen-free way to practise taking turns, losing kindly and thinking a few moves ahead.",
      "Look for short games with simple rules for younger players, and add a strategy game once they are ready for longer sessions.",
    ],
  },
  {
    id: "creative-art-toys", name: "Creative & Art Toys", art: "easel", palette: PAL.sunrise, tint: "#f9e2bd",
    blurb: "Easels, crayons, clay and paint for little artists.",
    guide: [
      "Creative play is about the making, not the masterpiece. Give a child good basic tools and a place to leave things half finished.",
      "Washable colours and a wipe-clean mat make it much easier to say yes to messy play.",
    ],
  },
  {
    id: "learning-development", name: "Learning & Development", art: "faces", palette: PAL.lavender, tint: "#e4def5",
    blurb: "Toys that grow fine motor, focus and feelings.",
    guide: [
      "Development toys are chosen for what they let a child practise: gripping, matching, sorting, naming feelings or staying with a task.",
      "They do not replace play with people. Use them as a starting point for talking, counting and laughing together.",
    ],
  },
  {
    id: "baby-toddler", name: "Baby & Toddler Toys", art: "rattle", palette: PAL.mint, tint: "#dcefe4",
    blurb: "Soft, sturdy first toys for ages 0 to 3.",
    guide: [
      "Babies learn through their mouths, hands and ears. Choose toys that are light, easy to grasp and made of a single, simple material.",
      "Always follow the age label, check toys for wear often, and keep small parts away from children under three.",
    ],
  },
  {
    id: "preschool-toys", name: "Preschool Toys", art: "train", palette: PAL.primary, tint: "#fbe6d0",
    blurb: "Pretend play, early maths and first words, ages 3 to 5.",
    guide: [
      "Preschoolers love to copy grown-ups, count everything and tell long, winding stories. Toys that support all three are a safe bet.",
      "Sets with lots of small pieces are great for sorting and counting, so keep a tub or tray handy.",
    ],
  },
  {
    id: "remote-control-toys", name: "Remote Control Toys", art: "rc", palette: PAL.ocean, tint: "#d3e3f1",
    blurb: "Crawlers, trucks, drones and boats you can drive.",
    guide: [
      "Remote control toys build hand-eye coordination and a feel for cause and effect. Start with a sturdy, slower model for first drivers.",
      "Check the battery type and charging time before you buy, and use drones and boats in open spaces away from people.",
    ],
  },
  {
    id: "dolls-action-figures", name: "Dolls & Action Figures", art: "doll", palette: PAL.candy, tint: "#fadde6",
    blurb: "Rag dolls, plush friends and figures with a story.",
    guide: [
      "Dolls and figures are how children rehearse the world: caring, adventuring, arguing and making up. Simple designs leave the most room for stories.",
      "Soft dolls suit the youngest players. From four, figure sets with a theme, such as space or dinosaurs, spark long play sessions.",
    ],
  },
  {
    id: "outdoor-sports", name: "Outdoor & Sports Toys", art: "ball", palette: PAL.moss, tint: "#dfe9cf",
    blurb: "Bikes, scooters, kites and balls for the garden or park.",
    guide: [
      "Outdoor play is where children build strength, balance and confidence. Start with a balance bike or scooter, then add games for friends.",
      "Always pair wheeled toys with a helmet and use them away from roads.",
    ],
  },
  {
    id: "musical-toys", name: "Musical Toys", art: "xylophone", palette: PAL.sunrise, tint: "#f8e0bb",
    blurb: "Xylophones, drums and ukuleles for small musicians.",
    guide: [
      "Music toys let children explore rhythm and pitch long before they can read a note. Real wooden and metal tones sound better and last longer than electronic beeps.",
      "Begin with shakers and drums, then move on to a xylophone, piano or ukulele when they want to play tunes.",
    ],
  },
  {
    id: "pretend-play", name: "Pretend Play Toys", art: "kitchen", palette: PAL.clay, tint: "#f6d9cc",
    blurb: "Kitchens, doctor kits, tea sets and tool benches.",
    guide: [
      "Pretend play builds language, empathy and planning. Real-feeling props such as pots, a stethoscope or a hammer invite children to act out what they have seen.",
      "A few good props go further than a crowded playroom. Rotate them every few weeks to keep play fresh.",
    ],
  },
  {
    id: "sensory-toys", name: "Sensory Toys", art: "sensoryballs", palette: PAL.lavender, tint: "#e6e0f4",
    blurb: "Textures, pop panels and calm-down jars.",
    guide: [
      "Sensory toys give hands and eyes something interesting to explore and can help children settle. Textures, gentle sounds and slow movement are all useful.",
      "Every child enjoys different sensations. Offer a few options and follow their lead.",
    ],
  },
  {
    id: "kids-learning-kits", name: "Kids' Learning Kits", art: "kitbox", palette: PAL.ocean, tint: "#cfdff0",
    blurb: "Everything in one box: letters, numbers, time and more.",
    guide: [
      "Learning kits bundle cards, tiles and a guide into one box, which makes it easy to start and easy to tidy up.",
      "Pick one that matches what your child is working on now and keep sessions short and playful.",
    ],
  },
  {
    id: "gifts-collections", name: "Gifts & Special Collections", art: "giftbox", palette: PAL.berry, tint: "#f1d6e1",
    blurb: "Gift sets and hampers for every birthday and welcome.",
    guide: [
      "Gift sets take the guesswork out of choosing. Each one pairs toys that work well together, from a newborn welcome box to a builder's birthday bundle.",
      "Add a note at checkout and we will pack it so it is ready to hand over.",
    ],
  },
];

export const CATEGORY_BY_ID: Record<CategoryId, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
) as Record<CategoryId, Category>;

export const categoryById = (id: string): Category | undefined => CATEGORY_BY_ID[id as CategoryId];
