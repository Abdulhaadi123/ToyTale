import type { ProductSummary } from "./catalog";

export type ReviewStatus = "approved" | "pending" | "hidden";

export interface Review {
  id: string;
  productId: string;
  author: string;
  city: string;
  rating: number;
  title: string;
  body: string;
  /** ISO date */
  date: string;
  helpful: number;
  status: ReviewStatus;
  /** reviews written by a visitor in this browser */
  local?: boolean;
}

const NAMES = ["Ayesha K.", "Hamza R.", "Sana M.", "Bilal A.", "Maryam S.", "Usman T.", "Hira N.", "Zain F.", "Fatima Q.", "Ali H.", "Noor U.", "Saad B.", "Iqra L.", "Danish P.", "Amna Z.", "Raza J."];
const CITIES = ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Sialkot", "Hyderabad"];
const KIDS = ["son", "daughter", "little one", "nephew", "niece", "grandson", "granddaughter"];

const TITLES: Record<number, string[]> = {
  5: ["Worth every rupee", "My child loves it", "Beautifully made", "Exactly what we wanted", "A big hit at home", "Great gift"],
  4: ["Really good", "Nice quality", "Happy with it", "Good value"],
  3: ["Decent for the price", "Good, with a small niggle"],
};
const BODIES: Record<number, string[]> = {
  5: [
    "My {kid} plays with the {name} every day. It feels solid and nothing has come loose after weeks of use.",
    "Bought this as a birthday gift and it was the first thing opened. It held attention for a good hour, which almost never happens.",
    "Arrived well packed and looks just like the pictures. Our {kid} is totally absorbed in it.",
    "We use the {name} during quiet time and it keeps my {kid} busy without a screen. Would happily buy again.",
    "Delivery took four days and the parcel was neatly packed. The quality is better than I expected for the price.",
  ],
  4: [
    "Good quality and my {kid} enjoys it. It took a little while to understand but now it is played with daily.",
    "Nice product. A little pricey, but you can see the difference in finish and the size is generous.",
    "Packaging was fine and delivery was quick. My {kid} likes it; I would have liked a clearer guide in the box.",
  ],
  3: [
    "It is fine and my {kid} plays with it, though I expected it to be a touch bigger. Delivery was on time.",
    "Decent toy for the price. The instructions could be clearer, but we worked it out together.",
  ],
};

function h(s: string): number {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) {
    x ^= s.charCodeAt(i);
    x = Math.imul(x, 16777619);
  }
  return ((x >>> 0) % 100000) / 100000;
}
const pick = <T,>(arr: T[], seed: number) => arr[Math.floor(seed * arr.length) % arr.length];

const EPOCH = Date.UTC(2026, 11, 1);

/** Deterministic sample reviews, so the page is stable. They are demo content, not real customers. */
export function reviewsFor(p: Pick<ProductSummary, "id" | "name" | "rating" | "reviewCount">, max = 10): Review[] {
  const n = Math.min(max, Math.max(3, Math.round(p.reviewCount / 14)));
  const out: Review[] = [];
  for (let i = 0; i < n; i++) {
    const seed = h(`${p.id}-${i}`);
    const noise = (seed - 0.62) * 2.2;
    const rating = Math.max(3, Math.min(5, Math.round(p.rating + noise)));
    const bodyPool = BODIES[rating];
    const body = pick(bodyPool, h(`${p.id}-b${i}`))
      .replace("{kid}", pick(KIDS, h(`${p.id}-k${i}`)))
      .replace("{name}", p.name);
    out.push({
      id: `${p.id}-r${i}`,
      productId: p.id,
      author: pick(NAMES, h(`${p.id}-n${i}`)),
      city: pick(CITIES, h(`${p.id}-c${i}`)),
      rating,
      title: pick(TITLES[rating], h(`${p.id}-t${i}`)),
      body,
      date: new Date(EPOCH - Math.floor(h(`${p.id}-d${i}`) * 170 + i * 6) * 86_400_000).toISOString().slice(0, 10),
      helpful: Math.floor(h(`${p.id}-h${i}`) * 14),
      status: i === n - 1 && h(`${p.id}-p`) > 0.82 ? "pending" : "approved",
    });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** Curated testimonials for the homepage (also sample content). */
export const TESTIMONIALS = [
  { name: "Ayesha K.", city: "Lahore", rating: 5, product: "Alphabet Beechwood Blocks", text: "The blocks are smooth, heavy in the right way and my four-year-old has already spelled her own name. Delivery to Lahore took three days." },
  { name: "Hamza R.", city: "Karachi", rating: 5, product: "Gear Builder Lab", text: "We built three machines in the first weekend. The idea booklet is actually useful, and my son keeps coming up with his own designs." },
  { name: "Sana M.", city: "Islamabad", rating: 5, product: "Wooden Shape Sorter Cube", text: "Bought it for my daughter's first birthday. It is sturdy, the colours are calm and it is still her favourite months later." },
  { name: "Bilal A.", city: "Faisalabad", rating: 4, product: "My First Microscope Set", text: "Great starter microscope. We looked at everything in the kitchen, and the prepared slides were a nice head start." },
] as const;
