import type { CardShape } from "./toys";

/**
 * Play guides and short essays. They suggest things to try; they make no claims
 * about child development outcomes, certifications or testing.
 */

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "list"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "try"; title: string; text: string };

export interface Story {
  slug: string;
  no: string;
  title: string;
  dek: string;
  kicker: string;
  toyIds: string[];
  tintHex: string;
  accentHex: string;
  shape: CardShape;
  blocks: Block[];
  readMins: number;
}

const RAW: Omit<Story, "readMins">[] = [
  {
    slug: "five-ways-to-knock-over-a-rainbow",
    no: "01",
    title: "Five ways to knock over a rainbow (on purpose)",
    dek: "A rainbow stacker has exactly one rule: it falls over. Here's how to make that the best part.",
    kicker: "Play guide · Bow · Ages 0–3",
    toyIds: ["rainbow-stacker"],
    tintHex: "#f1c1b0",
    accentHex: "#c8553d",
    shape: "arch",
    blocks: [
      {
        type: "p",
        text: "Every toy has a job it's secretly for. A rainbow stacker's job is falling over, and it is very good at it. Arches don't mind being stacked wrong, nested right, or abandoned halfway through a tunnel. That's the point.",
      },
      { type: "h2", text: "1. The tunnel" },
      {
        type: "p",
        text: "Lay the two biggest arches side by side on the rug and send a ball, or a small car, straight through. Then ask the only question that matters: what if we made the tunnel longer?",
      },
      { type: "h2", text: "2. The bridge" },
      {
        type: "p",
        text: "Stand one arch on its flat feet and let a small toy walk over it. The smallest arch makes a bridge for a thumb-sized traveller. The biggest makes a bridge for a bear.",
      },
      { type: "h2", text: "3. Smallest first" },
      {
        type: "p",
        text: "Stack them smallest to biggest, then biggest to smallest. Argue, cheerfully, about which is better. There's no right answer, and that's the best kind.",
      },
      { type: "h2", text: "4. The wobble test" },
      {
        type: "p",
        text: "Balance the smallest arch upside-down on the biggest and count together until it falls. Beat the count next time. Falling isn't the end of the game. It's part of it.",
      },
      { type: "h2", text: "5. Colour hunt" },
      {
        type: "p",
        text: "Hold up one arch and send your explorer to find something the same colour. Bring it back. Make a pile. Give the pile a name.",
      },
      { type: "quote", text: "A toy with one rule, that it falls over, is a toy with a thousand games." },
      {
        type: "try",
        title: "A note for grown-ups",
        text: "Stay close for the youngest players and let them lead. The rainbow doesn't mind being built “wrong”. That's what knocking it over is for.",
      },
    ],
  },
  {
    slug: "t-minus-five-a-rainy-day-launch",
    no: "02",
    title: "T-minus five: a rainy-day launch you can build on the rug",
    dek: "Rain cancels every plan except one. Fortunately, a rocket only needs a floor.",
    kicker: "Play guide · Nova · Ages 3–8",
    toyIds: ["wooden-rocket"],
    tintHex: "#a9cade",
    accentHex: "#1b2742",
    shape: "pill",
    blocks: [
      {
        type: "p",
        text: "Rain has a way of cancelling every plan except the good ones. Here's a launch you can run from the living-room floor, with no countdown clock needed. (You are the countdown clock.)",
      },
      { type: "h2", text: "Build the rocket from the bottom up" },
      {
        type: "p",
        text: "Stack the stages in whatever order you like. There's no wrong rocket. Say each stage's name out loud as it goes on. Pip, the peg astronaut, rides along, though he has concerns.",
      },
      { type: "h2", text: "Pick a mission" },
      {
        type: "p",
        text: "Pip needs to reach the sofa. Or the moon, which is behind the sofa. Or the kitchen, for reasons that will become clear. A mission gives the countdown something to mean.",
      },
      { type: "h2", text: "Count down, and mind the pause" },
      {
        type: "p",
        text: "Five, four, three, two, one. The trick is the pause before lift-off. Make it longer than anyone expects, then watch their face.",
      },
      { type: "h2", text: "Separate the stages" },
      {
        type: "p",
        text: "Lift the stages away one by one as the rocket “climbs”, and say what each one just did. The base stage drops away first. Pip hangs on.",
      },
      {
        type: "list",
        items: [
          "Draw the flight on paper afterwards: where did Nova go?",
          "Who did she meet on the way?",
          "What did Pip say when he got there?",
        ],
      },
      { type: "quote", text: "Five… four… three…" },
      {
        type: "try",
        title: "Try the countdown",
        text: "There's a little countdown on the Play Room page if you want to practise your timing before the real thing.",
      },
    ],
  },
  {
    slug: "why-the-best-toys-do-less",
    no: "03",
    title: "Why the best toys do less",
    dek: "A toy that does everything leaves nothing for the child to do.",
    kicker: "Essay · Open-ended play",
    toyIds: ["rainbow-stacker", "sensory-cube"],
    tintHex: "#f5dc9a",
    accentHex: "#d8921f",
    shape: "squircle",
    blocks: [
      {
        type: "p",
        text: "There is a kind of toy that does everything. It sings the alphabet, flashes the lights, announces the colour, and congratulates itself when it's finished. The child presses the button. The toy performs. The child watches.",
      },
      {
        type: "p",
        text: "Then there's a wooden arch. It sits there. It has no opinions. And so somebody has to decide what it is.",
      },
      { type: "h2", text: "A toy is an opening line" },
      {
        type: "p",
        text: "That's the idea we keep coming back to. A good toy starts a sentence and trusts the child to finish it. The arch becomes a bridge, a bed for a bear, a mouth, a moon. None of those are printed on the box.",
      },
      { type: "quote", text: "Doing less means handing over the plot." },
      { type: "h2", text: "What “doing less” isn't" },
      {
        type: "p",
        text: "It isn't boring, and it isn't plain. A toy can be beautiful, tactile, even surprising (a gear that clicks, a bulb that lights) and still leave the story to whoever's holding it.",
      },
      { type: "h2", text: "Four questions we ask" },
      {
        type: "list",
        items: [
          "Does it start a story, or finish one?",
          "Is it good for the grown-up on the floor too?",
          "Will it still make sense when the novelty fades?",
          "Does it tell you honestly what it is?",
        ],
      },
      {
        type: "p",
        text: "None of this means a toy that blinks is bad. It means these are the questions we use to decide which ones go on our shelf.",
      },
    ],
  },
  {
    slug: "debugging-is-just-a-game",
    no: "04",
    title: "Debugging is just a game: playing with Rollo",
    dek: "Rollo does exactly what you tell it. Exactly. That's what makes it such a good teacher.",
    kicker: "Play guide · Rollo · Ages 8+",
    toyIds: ["coding-bot"],
    tintHex: "#e8b29c",
    accentHex: "#98382a",
    shape: "blob",
    blocks: [
      {
        type: "p",
        text: "Rollo does exactly what you tell it. Not what you meant, not what you hoped, not what any reasonable robot would have guessed. It's irritating for about thirty seconds, and then it becomes the whole game.",
      },
      { type: "h2", text: "A program is a list of steps" },
      {
        type: "p",
        text: "Lay out the arrow tiles on the floor in the order you want Rollo to follow: forward, forward, turn. Press go. Watch what happens. If you want to warm up first, the Teach Rollo puzzle on the Play Room page is a tiny version of the same idea.",
      },
      { type: "h2", text: "A bug is a step that doesn't do what you meant" },
      {
        type: "p",
        text: "When Rollo drives into the sofa leg, nobody did anything wrong. A step was missing, or in the wrong place. Finding it is the game.",
      },
      { type: "h2", text: "Three games to try" },
      {
        type: "list",
        items: [
          "Tape maze: stick masking tape down as walls and plan the whole path before you lay a single tile.",
          "Bug hunt: give a friend a program with one deliberate mistake. Their job is to find it.",
          "Loop it: swap three identical steps for one loop tile. Same journey, shorter program.",
        ],
      },
      { type: "quote", text: "Instructions received. Probably." },
      {
        type: "try",
        title: "The rule of the game",
        text: "No fixing the program by hand. If it's wrong, change the tiles and press go again.",
      },
    ],
  },
  {
    slug: "a-bedtime-tour-of-the-cosmos-board",
    no: "05",
    title: "A bedtime tour of the Cosmos board",
    dek: "The Sun sits in the middle. Everything else goes around it. That one idea is enough to fill a bedtime.",
    kicker: "Play guide · Sol · Ages 3–8",
    toyIds: ["solar-puzzle"],
    tintHex: "#bcd3c2",
    accentHex: "#3f6b57",
    shape: "circle",
    blocks: [
      {
        type: "p",
        text: "The Sun sits in the middle and everything else goes around it. That single idea is enough to fill a whole bedtime, especially when you can hold every planet in your hand.",
      },
      { type: "h2", text: "Place each sphere in its groove" },
      {
        type: "p",
        text: "Take them all out and put them back one at a time. Say each name out loud. Ask which one is closest to the Sun, which is furthest, and which one wears a ring.",
      },
      { type: "h2", text: "Play the empty orbit" },
      {
        type: "p",
        text: "Close your eyes while a grown-up hides one sphere. Open them. Which groove is empty? Which planet has gone missing?",
      },
      { type: "h2", text: "Make a wrong solar system" },
      {
        type: "p",
        text: "Swap two spheres. Does it look right? What's wrong with it? A child who can tell you why it looks wrong already knows more than they realise.",
      },
      { type: "quote", text: "Everything goes around something." },
      {
        type: "try",
        title: "A note on facts",
        text: "The board is a toy, so sizes and distances are for fun. If you want the real numbers, a library book will happily provide them.",
      },
    ],
  },
  {
    slug: "close-the-loop-your-first-circuit",
    no: "06",
    title: "Close the loop: your first circuit in four minutes",
    dek: "A circuit is a loop. Break the loop anywhere and everything stops.",
    kicker: "Play guide · Volt · Ages 8+",
    toyIds: ["circuit-lab"],
    tintHex: "#cdd5e4",
    accentHex: "#4a7ca3",
    shape: "ticket",
    blocks: [
      {
        type: "p",
        text: "A circuit is a loop. That's all it is. Electricity leaves the battery, travels through the parts and returns, and if the loop is broken anywhere, it stops.",
      },
      { type: "h2", text: "Build the loop" },
      {
        type: "p",
        text: "Snap the battery, switch, bulb and fan into a row, then complete the circle. Flip the switch. If the bulb lights, you've closed the loop.",
      },
      { type: "h2", text: "Break it on purpose" },
      {
        type: "p",
        text: "Take one module out. What stops? Everything, or just one part? Put it back and find out whether you were right.",
      },
      { type: "h2", text: "Does the order matter?" },
      {
        type: "p",
        text: "Shuffle the modules and try again. In a simple loop like this, the order usually doesn't change what works. Test it yourself instead of taking our word for it.",
      },
      { type: "quote", text: "Flip the switch. Go on." },
      {
        type: "try",
        title: "A note for grown-ups",
        text: "Follow the instructions that come with any kit that uses batteries, and keep batteries well away from little ones.",
      },
    ],
  },
];

function minutes(blocks: Block[]): number {
  const words = blocks
    .map((b) => ("text" in b ? b.text : b.items.join(" ")))
    .join(" ")
    .split(/\s+/).length;
  return Math.max(2, Math.round(words / 200));
}

export const STORIES: Story[] = RAW.map((s) => ({ ...s, readMins: minutes(s.blocks) }));

export const storyBySlug = (slug: string): Story | undefined =>
  STORIES.find((s) => s.slug === slug);
