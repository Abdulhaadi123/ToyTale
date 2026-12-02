export interface FaqItem {
  q: string;
  a: string;
}
export interface FaqGroup {
  title: string;
  items: FaqItem[];
}

/**
 * Answers only say what is true of this site today. Shipping, returns and
 * payments are marked as not live rather than guessed at.
 */
export const FAQ_GROUPS: FaqGroup[] = [
  {
    title: "The toys",
    items: [
      {
        q: "What do the age ranges mean?",
        a: "We group toys into three chapters: The Littles (0–3), The Builders (3–8) and The Inventors (8+). Each toy page shows its own range. Ages are guidance, and you know your child best. Stay close to the youngest players, whatever the toy.",
      },
      {
        q: "Are the 3D toys on this site the real products?",
        a: "No. The 3D models are storybook sketches we built so you can spin and pull apart a toy on screen. The photographs are the real toys. Anything labelled “Storybook sketch” is a drawing.",
      },
      {
        q: "How do you talk about materials and safety?",
        a: "Each toy page lists the materials plainly. We don't print certifications, test results or safety marks unless we hold the paperwork. When we do, they'll appear on that toy's page, and not before.",
      },
      {
        q: "Where can I see more photos?",
        a: "The Picture Book has every toy up close, plus a tap-through story mode. Each toy page also has a “Look closer” photograph with numbered notes.",
      },
    ],
  },
  {
    title: "The Toy Box",
    items: [
      {
        q: "How do I add a toy to my Toy Box?",
        a: "Drag the toy's photo onto the chest at the bottom of the screen, or press the plus button on any toy (the toy flies in by itself). On a phone, press and hold a photo for a moment, then drag. The plus button works everywhere, including with a keyboard.",
      },
      {
        q: "Is checkout live?",
        a: "Not yet. Your Toy Box is saved on your device and “Reserve my Toy Box” is a demo: nothing is charged, nothing is sent. Real checkout will be connected before launch.",
      },
      {
        q: "Which currencies do you show?",
        a: "Pakistani rupees (PKR) and US dollars (USD). Use the switch in the header. The two prices are listed separately for each toy; one isn't converted live from the other.",
      },
      {
        q: "What is “pack three, save 10%”?",
        a: "A demo offer carried over from the prototype so the Toy Box has something to calculate. Real pricing and offers will be confirmed at launch.",
      },
    ],
  },
  {
    title: "Shipping & returns",
    items: [
      {
        q: "Where do you deliver, and how long does it take?",
        a: "We're still finalising delivery areas and times, so we'd rather say nothing than guess. Write to us and we'll tell you the moment it's live.",
      },
      {
        q: "What is the returns policy?",
        a: "It isn't published yet. We'll put it here, in plain words, before we take a single real order.",
      },
    ],
  },
  {
    title: "This website",
    items: [
      {
        q: "Does it work without a mouse?",
        a: "Yes. Everything can be reached with a keyboard, there's a skip link at the top of every page, and every drag-and-drop has a plain button alternative.",
      },
      {
        q: "Can I turn the motion down?",
        a: "If your device is set to “reduce motion” the site switches off the smooth scrolling, intro, page-turn transitions and scroll-driven animation, and shows the content plainly.",
      },
      {
        q: "Why does it make little sounds?",
        a: "Soft wooden taps and notes play only when you touch something: dropping a toy in the box, a block, the xylophone. There's a speaker button in the header to switch them off.",
      },
      {
        q: "Can I follow ToyTale somewhere?",
        a: "Our social accounts are coming soon. For now, say hello through the contact page.",
      },
    ],
  },
];
