import { BRANDS, PURPOSES, SKILLS, type Category, type ProductSummary } from "@/data/catalog";
import { formatPKR } from "@/lib/format";

/*
 * The assistant's "brain": the one place that turns what a shopper said into toys to show.
 *
 * THIS FILE IS THE HAND-OFF POINT FOR THE REAL AI. The panel (src/components/assistant) only ever calls a `Brain`:
 * give it what the shopper said and it returns Tally's reply plus the ids of the shop's products to show under it.
 * `demoBrain` below is a small rule-based stand-in (age, budget and toy type from the words) so the screen works with
 * the shop's real products today. To use a real AI, write another `Brain` (for example one that calls a server route)
 * that returns the same `BrainReply`, and export it as `assistantBrain` from `src/lib/assistant/index.ts`. Nothing else changes.
 */

/** What one request understood. */
export interface Search {
  /** words left after the age and the budget were taken out ("wooden", "puzzle") */
  words: string[];
  /** shop categories the words point to */
  categoryIds: string[];
  /** a child's age in years (0.5 = six months) */
  age: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  sort: "best" | "cheapest" | "newest";
  sale: boolean;
}

/** What the panel keeps between messages so "show more" and "cheaper" make sense. */
export interface BrainSession {
  search: Search | null;
  /** ids already shown for the current search, in the order shown */
  shown: string[];
}

export const EMPTY_SESSION: BrainSession = { search: null, shown: [] };

export interface BrainInput {
  /** what the shopper said or typed */
  text: string;
  session: BrainSession;
  /** the shop's products as the shopper sees them right now (live stock and prices) */
  products: ProductSummary[];
  categories: Category[];
}

export interface BrainReply {
  /** what Tally writes */
  text: string;
  /** what Tally says aloud: the same words, written the way people say them */
  speech: string;
  /** ids of the shop's products to show under the message, best first. Only ids that exist in `products`. */
  productIds: string[];
  /** the one toy Tally recommends most; the screen marks it as her pick. Must be one of `productIds`. */
  pickId?: string;
  /** more matches are waiting for "show more" */
  hasMore: boolean;
  /** short labels for what was understood: "Age 4", "Under Rs 3,000" */
  understood: string[];
  /** ideas for the next message, shown as buttons */
  suggestions: string[];
  mood: "happy" | "oops" | "calm";
  session: BrainSession;
}

export type Brain = (input: BrainInput) => BrainReply | Promise<BrainReply>;

/** Messages the first screen offers. The demo brain understands every one of them. */
export const STARTER_PROMPTS = ["Wooden puzzles for a 4-year-old", "Gifts under Rs 5,000", "STEM kits for 8+", "Baby toys"] as const;

const PAGE_SIZE = 4;

/* ------------------------------------------------------------------ reading what was said */

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9.,+\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const NUM = `(\\d+(?:\\.\\d+)?|${Object.keys(NUMBER_WORDS).join("|")})`;
const toNumber = (x: string) => (/^\d/.test(x) ? parseFloat(x) : (NUMBER_WORDS[x] ?? NaN));

const YEARS = "(?:years?|yrs?|saal|sal)";
const AGE_RANGE = new RegExp(`\\b${NUM}\\s*(?:-|to)\\s*${NUM}\\s*${YEARS}\\b(?:\\s*[- ]?\\s*olds?)?`);
const AGE_YEARS = new RegExp(`\\b${NUM}\\s*[- ]?\\s*${YEARS}\\b(?:\\s*[- ]?\\s*olds?)?`);
const AGE_MONTHS = new RegExp(`\\b${NUM}\\s*[- ]?\\s*(?:months?|mos?|mahine|mahina)\\b(?:\\s*[- ]?\\s*olds?)?`);
const AGE_LABELLED = new RegExp(`\\b(?:aged?|ages)\\s*(?:of\\s*)?${NUM}\\b`);
const AGE_PLUS = /\b(\d{1,2})\s*\+/;
const AGE_WORDS: Record<string, number> = { preschooler: 4, kindergarten: 5, tween: 10, teen: 13, teens: 13, teenager: 13 };

function takeAge(s: string): { age: number | null; rest: string } {
  const range = s.match(AGE_RANGE);
  if (range) {
    const a = toNumber(range[1]);
    const b = toNumber(range[2]);
    if (!Number.isNaN(a) && !Number.isNaN(b)) return { age: (a + b) / 2, rest: s.replace(range[0], " ") };
  }
  const years = s.match(AGE_YEARS);
  if (years && !Number.isNaN(toNumber(years[1]))) return { age: toNumber(years[1]), rest: s.replace(years[0], " ") };
  const months = s.match(AGE_MONTHS);
  if (months && !Number.isNaN(toNumber(months[1]))) return { age: Math.max(0.1, toNumber(months[1]) / 12), rest: s.replace(months[0], " ") };
  const labelled = s.match(AGE_LABELLED);
  if (labelled && !Number.isNaN(toNumber(labelled[1]))) return { age: toNumber(labelled[1]), rest: s.replace(labelled[0], " ") };
  const plus = s.match(AGE_PLUS);
  if (plus) return { age: parseInt(plus[1], 10), rest: s.replace(plus[0], " ") };
  for (const w of s.split(" ")) {
    if (AGE_WORDS[w] !== undefined) return { age: AGE_WORDS[w], rest: s.replace(w, " ") };
  }
  return { age: null, rest: s };
}

const AMOUNT = "(rs\\.?\\s*|pkr\\s*)?(\\d[\\d,]*(?:\\.\\d+)?)\\s*(k\\b|thousand\\b|hazar\\b|hazaar\\b)?\\s*(rs\\b|pkr\\b|rupees?\\b|rupay\\b|rupaye\\b)?";
const BETWEEN = new RegExp(`\\bbetween\\s+${AMOUNT}\\s*(?:and|to|-)\\s*${AMOUNT}`);
const PLAIN_RANGE = new RegExp(`\\b${AMOUNT}\\s*(?:to|-)\\s*${AMOUNT}`);
const UNIT_AFTER = /^\s*(pcs?|pieces?|pack|packs|cm|mm|kg|g\b|inch|inches|keys?|notes?|channels?|ml|l\b|months?|years?|yrs?|x\b)/;

const money = (digits: string, scale: string | undefined) => {
  const n = parseFloat(digits.replace(/,/g, ""));
  if (Number.isNaN(n)) return NaN;
  return scale ? n * 1000 : n;
};

function takePrice(s: string): { min: number | null; max: number | null; rest: string } {
  const range = s.match(BETWEEN) ?? s.match(PLAIN_RANGE);
  if (range) {
    const a = money(range[2], range[3]);
    const b = money(range[6], range[7]);
    if (!Number.isNaN(a) && !Number.isNaN(b) && a >= 100 && b >= 100) {
      return { min: Math.min(a, b), max: Math.max(a, b), rest: s.replace(range[0], " ") };
    }
  }
  let min: number | null = null;
  let max: number | null = null;
  let rest = s;
  for (const m of s.matchAll(new RegExp(AMOUNT, "g"))) {
    const value = money(m[2], m[3]);
    if (Number.isNaN(value) || value < 1) continue;
    const start = m.index ?? 0;
    const after = s.slice(start + m[0].length);
    if (UNIT_AFTER.test(after)) continue;
    const before = s.slice(Math.max(0, start - 28), start);
    const currency = !!(m[1] || m[4]);
    let cue: "max" | "min" | "around" | null = null;
    if (/(under|below|less than|within|upto|up to|max|maximum|not more than|budget(?: of| is)?|cheaper than)\s*$/.test(before) || /^\s*(tak|se kam|ke andar|ke ander)\b/.test(after)) cue = "max";
    else if (/(over|above|more than|at least|min|minimum|from|starting(?: at| from)?)\s*$/.test(before) || /^\s*(se zyada|se ziada|se upar)\b/.test(after)) cue = "min";
    else if (/(around|about|approx(?:imately)?|nearly|roughly)\s*$/.test(before)) cue = "around";
    if (!cue && !currency && value < 500) continue;
    if (cue === "min") min = value;
    else if (cue === "around") {
      min = Math.round(value * 0.8);
      max = Math.round(value * 1.2);
    } else max = value;
    rest = rest.replace(m[0], " ");
  }
  return { min, max, rest };
}

const STOP = new Set(
  `a an the for to of in on at by from up and or with without me my mine i we you your us our show find get give need needs want wants looking look search something anything some any please can could would should will like
   toy toys kid kids child children boy boys girl girls son daughter nephew niece brother sister old year years yr yrs age aged ages under below over above than less more most around about budget rs pkr rupee rupees rupay
   price prices cost costs best top popular favourite favourites favorite favorites trending bestseller bestsellers seller sellers selling cheap cheapest cheaper sasta sale sales discount discounted offer offers deal deals off new newest latest arrivals arrival
   is are it its that this these those what which who when where how do does have has got there here buy purchase order add cart also too just only very really good great nice better options option ideas idea recommend suggest suggestions
   ke ka ki ko liye chahiye chahie mujhe dikhao batao bacha bache bachay bachon hai tak se kam zyada upar hazar hazaar saal sal mahine khilona khilone khilonay khilonon
   hi hello hey salam salaam assalam alaikum aoa thanks thank shukriya now one two three four five six seven eight nine ten eleven twelve`
    .split(/\s+/)
    .filter(Boolean)
);

/** Words that point at a shop category. Only used when the category exists in the shop. */
const CATEGORY_WORDS: Record<string, string[]> = {
  "educational-toys": ["educational", "learning", "abc", "alphabet", "counting", "letters", "numbers"],
  "stem-toys": ["stem", "robot", "robots", "robotics", "coding", "code", "circuit", "circuits", "engineering", "gears"],
  "science-kits": ["science", "experiment", "experiments", "microscope", "telescope", "chemistry", "volcano"],
  "building-blocks": ["blocks", "block", "bricks", "brick", "building", "build", "construction", "magnetic", "tiles", "lego"],
  "wooden-toys": ["wooden", "wood", "beechwood"],
  "montessori-toys": ["montessori"],
  "puzzle-games": ["puzzle", "puzzles", "jigsaw", "jigsaws", "tangram", "maze"],
  "board-games": ["board", "game", "games", "chess", "checkers"],
  "creative-art-toys": ["art", "craft", "crafts", "paint", "painting", "draw", "drawing", "colour", "color", "crayon", "crayons", "clay"],
  "baby-toddler": ["baby", "babies", "infant", "newborn", "toddler", "toddlers", "rattle", "teether"],
  "preschool-toys": ["preschool"],
  "remote-control-toys": ["remote", "rc", "drone", "drones", "car", "cars", "boat", "helicopter"],
  "dolls-action-figures": ["doll", "dolls", "figure", "figures", "plush", "teddy", "dollhouse"],
  "outdoor-sports": ["outdoor", "outside", "sports", "football", "kite", "bike", "scooter", "bubble", "bubbles"],
  "musical-toys": ["music", "musical", "piano", "drum", "drums", "xylophone", "ukulele", "guitar", "instrument", "instruments"],
  "pretend-play": ["pretend", "kitchen", "doctor", "tools", "workbench", "tea"],
  "sensory-toys": ["sensory", "fidget", "calm", "calming"],
  "kids-learning-kits": ["kit", "kits"],
  "gifts-collections": ["gift", "gifts", "present", "presents", "hamper", "birthday", "bundle"],
};

const GENERIC_NAME_WORDS = new Set(["toys", "toy", "games", "game", "kits", "kit", "and", "play", "kids", "special", "collections", "learning"]);

/** Plain plural handling so "puzzles" finds "puzzle". */
const stem = (w: string) => (w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);

function categoriesFor(words: string[], categories: Category[]): string[] {
  const stems = new Set(words.map(stem));
  const found: string[] = [];
  for (const c of categories) {
    const own = CATEGORY_WORDS[c.id] ?? norm(c.name).split(" ").filter((w) => w.length > 2 && !GENERIC_NAME_WORDS.has(w));
    if (own.some((w) => stems.has(stem(w)))) found.push(c.id);
  }
  return found;
}

export function readSearch(text: string, categories: Category[]): Search {
  const said = norm(text);
  const sale = /\b(sale|discount|discounted|offers?|deals?)\b/.test(said);
  const cheapest = /\b(cheap|cheapest|cheaper|affordable|sasta|sastay|lowest price|low price)\b/.test(said);
  const newest = /\b(newest|latest|new arrivals?|just in|new)\b/.test(said);
  const aged = takeAge(said);
  const priced = takePrice(aged.rest);
  const words = priced.rest
    .split(" ")
    .map((w) => w.replace(/^[.,-]+|[.,-]+$/g, ""))
    .filter((w) => w.length > 1 && !STOP.has(w) && !/^\d/.test(w));
  return {
    words: [...new Set(words)],
    categoryIds: categoriesFor(words, categories),
    age: aged.age,
    minPrice: priced.min,
    maxPrice: priced.max,
    sort: cheapest ? "cheapest" : newest ? "newest" : "best",
    sale,
  };
}

/* ------------------------------------------------------------------ finding toys */

const unit = (p: ProductSummary) => p.salePrice ?? p.price;

interface Indexed {
  p: ProductSummary;
  nameTokens: string[];
  text: string;
}

function index(products: ProductSummary[], categories: Category[]): Indexed[] {
  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? "";
  const brand = (id: string) => BRANDS.find((b) => b.id === id)?.name ?? "";
  return products.map((p) => ({
    p,
    nameTokens: norm(p.name).split(" ").map(stem),
    text: norm(
      [p.tagline, brand(p.brand), ...p.categories.map(categoryName), ...p.skills.map((x) => SKILLS.find((k) => k.id === x)?.label ?? ""), ...p.purposes.map((x) => PURPOSES.find((k) => k.id === x)?.label ?? "")].join(" ")
    )
      .split(" ")
      .map(stem)
      .join(" "),
  }));
}

/** A word counts as in a toy's name when it is the same word or a longer form of it ("robot" in "robotics"), never "car" in "cards". */
const inName = (tokens: string[], w: string) => tokens.some((t) => t === w || (w.length >= 4 && t.startsWith(w) && t.length - w.length <= 4));

function rank(search: Search, rows: Indexed[], strict: { price: boolean; age: boolean }, categories: Category[]): ProductSummary[] {
  const words = search.words.map(stem);
  // the shop categories each word points to, so "wooden puzzles" wants toys that are wooden AND puzzles
  const pointsTo = words.map((w) =>
    categories
      .filter((c) => (CATEGORY_WORDS[c.id] ?? norm(c.name).split(" ").filter((x) => x.length > 2 && !GENERIC_NAME_WORDS.has(x))).some((x) => stem(x) === w))
      .map((c) => c.id)
  );
  const topical = words.length > 0 || search.categoryIds.length > 0;
  const scored: { p: ProductSummary; score: number }[] = [];
  for (const { p, nameTokens, text } of rows) {
    if (strict.age && search.age !== null && !(p.ageMin <= search.age && search.age <= p.ageMax)) continue;
    if (strict.price) {
      if (search.maxPrice !== null && unit(p) > search.maxPrice) continue;
      if (search.minPrice !== null && unit(p) < search.minPrice) continue;
    }
    if (search.sale && !p.salePrice) continue;

    let topic = 0;
    let strong = 0;
    let weak = 0;
    words.forEach((w, i) => {
      let best = 0;
      if (inName(nameTokens, w)) best = 3;
      else if (pointsTo[i].includes(p.categories[0])) best = 3;
      else if (pointsTo[i].some((c) => p.categories.includes(c))) best = 2;
      else if (text.includes(w)) best = 1;
      topic += best * 2;
      if (best >= 2) strong += 1;
      else if (best === 1) weak += 1;
    });
    if (topical) {
      // when the words point at a shop category, a toy has to be in it or carry the word in its name
      const fits = search.categoryIds.length > 0 ? strong > 0 : strong + weak > 0;
      if (!fits) continue;
    }
    if (words.length > 1 && strong === words.length) topic += 5;
    if (search.categoryIds.includes(p.categories[0])) topic += 2;

    let score = topic + (p.popularity / 100) * 1.5 + p.rating / 5 + (p.isBestseller ? 0.4 : 0);
    if (search.age !== null && p.ageMax < 90) {
      const mid = (p.ageMin + p.ageMax) / 2;
      const half = Math.max(1, (p.ageMax - p.ageMin) / 2);
      score += Math.max(0, 2 * (1 - Math.abs(search.age - mid) / (half + 1)));
    }
    if (p.stock <= 0) score -= 8;
    scored.push({ p, score });
  }
  if (search.sort === "cheapest") scored.sort((a, b) => unit(a.p) - unit(b.p) || b.score - a.score);
  else if (search.sort === "newest") scored.sort((a, b) => (a.p.createdAt < b.p.createdAt ? 1 : a.p.createdAt > b.p.createdAt ? -1 : b.score - a.score));
  else scored.sort((a, b) => b.score - a.score);
  const inStock = scored.filter((x) => x.p.stock > 0);
  return (inStock.length ? inStock : scored).map((x) => x.p);
}

/** Looks for matches; if there are none, loosens one thing at a time and says what it loosened. */
function find(search: Search, rows: Indexed[], categories: Category[]): { list: ProductSummary[]; note: string | null; search: Search } {
  const exact = rank(search, rows, { price: true, age: true }, categories);
  if (exact.length) return { list: exact, note: null, search };
  if (search.maxPrice !== null || search.minPrice !== null) {
    const wider: Search = { ...search, maxPrice: search.maxPrice === null ? null : Math.round(search.maxPrice * 1.3), minPrice: search.minPrice === null ? null : Math.round(search.minPrice * 0.7) };
    const list = rank(wider, rows, { price: true, age: true }, categories);
    if (list.length) return { list, note: "Nothing fits that budget exactly, so these are a little above it.", search: wider };
  }
  if (search.age !== null) {
    const list = rank(search, rows, { price: true, age: false }, categories);
    if (list.length) return { list, note: "I couldn't find one made for that exact age, so these are the closest.", search };
  }
  if (search.maxPrice !== null || search.minPrice !== null) {
    const list = rank(search, rows, { price: false, age: false }, categories);
    if (list.length) return { list, note: "Nothing matches that budget, so here is the closest in that range of toys.", search };
  }
  return { list: [], note: null, search };
}

/* ------------------------------------------------------------------ writing the answer */

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const priceText = (s: Search) => {
  if (s.minPrice !== null && s.maxPrice !== null) return `between ${formatPKR(s.minPrice)} and ${formatPKR(s.maxPrice)}`;
  if (s.maxPrice !== null) return `under ${formatPKR(s.maxPrice)}`;
  if (s.minPrice !== null) return `over ${formatPKR(s.minPrice)}`;
  return "";
};

const ageText = (age: number) => {
  if (age < 1) {
    const m = Math.max(1, Math.round(age * 12));
    return `${m} month${m === 1 ? "" : "s"}`;
  }
  return `${Math.round(age * 10) / 10}`.replace(/\.0$/, "");
};

/** "a 4-year-old", "an 8-year-old", "a 6-month-old" */
const childOf = (age: number) => {
  const label = age < 1 ? `${Math.max(1, Math.round(age * 12))}-month-old` : `${ageText(age)}-year-old`;
  return `${/^(8|11|18)\b/.test(label) ? "an" : "a"} ${label}`;
};

/** Category names in the middle of a sentence: "STEM Toys" becomes "STEM toys", "Baby & Toddler Toys" becomes "baby & toddler toys". */
const inSentence = (name: string) => name.split(" ").map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase())).join(" ");

function categoryNames(s: Search, categories: Category[]): string[] {
  return s.categoryIds.map((id) => categories.find((c) => c.id === id)?.name).filter((n): n is string => !!n);
}

function understood(s: Search, categories: Category[]): string[] {
  const out: string[] = [];
  const named = categoryNames(s, categories);
  out.push(...(named.length ? named.slice(0, 2) : s.words.slice(0, 2).map(cap)));
  if (s.age !== null) out.push(`Age ${ageText(s.age)}`);
  const price = priceText(s);
  if (price) out.push(cap(price));
  if (s.sale) out.push("On sale");
  if (s.sort === "cheapest") out.push("Cheapest first");
  if (s.sort === "newest") out.push("Newest first");
  return out;
}

function topicText(s: Search, categories: Category[]): string {
  const named = categoryNames(s, categories);
  if (named.length) return named.slice(0, 2).map(inSentence).join(" and ");
  if (s.words.length) return `${s.words.slice(0, 3).join(" ")} toys`;
  return "toys";
}

/** "Rs 3,000" is read as "3,000 rupees", "&" as "and", and a dash as "to". */
export function forSpeech(text: string): string {
  return text
    // the amount ends on a digit, so the comma in "Rs 4,200, down from …" stays after "rupees" instead of inside the number
    .replace(/Rs\s?(\d[\d,]*\d|\d)/g, "$1 rupees")
    .replace(/\s&\s/g, " and ")
    .replace(/[–—]/g, " to ")
    .replace(/\s+/g, " ")
    .trim();
}

type ReplyParts = Pick<BrainReply, "text" | "session"> & Partial<Omit<BrainReply, "text" | "session">>;

const reply = (parts: ReplyParts): BrainReply => ({
  speech: forSpeech(parts.text),
  productIds: [],
  hasMore: false,
  understood: [],
  suggestions: [],
  mood: "calm",
  ...parts,
});

const MORE = /^(?:show\s+)?(?:me\s+)?(?:more|next|another|others|some more|anything else|something else)\b/;
const HELLO = /^(?:hi|hello|hey|salam|salaam|assalam(?:u|o)?(?: ?o)?(?: ?alaikum)?|aoa|good (?:morning|afternoon|evening))\b/;
const THANKS = /\b(?:thanks|thank you|shukriya|shukria)\b/;
const HELP = /\b(?:help|what can you do|how does this work|how do you work)\b/;

export const demoBrain: Brain = ({ text, session, products, categories }) => {
  const said = text.trim();
  const s = norm(said);
  const keep = { session };
  if (!s) {
    return reply({ text: "I didn't catch that. Tell me who the toy is for and what you'd like to spend.", suggestions: [...STARTER_PROMPTS], mood: "oops", ...keep });
  }
  if (THANKS.test(s) && s.split(" ").length <= 6) {
    return reply({ text: "Happy to help. Want to look at anything else?", suggestions: ["Best sellers", "Gifts under Rs 5,000"], mood: "happy", ...keep });
  }
  if (HELLO.test(s) && s.split(" ").length <= 4) {
    return reply({ text: "Hi, I'm Tally. Tell me who the toy is for and what you'd like to spend, and I'll find a few that fit.", suggestions: [...STARTER_PROMPTS], mood: "happy", ...keep });
  }
  if (HELP.test(s)) {
    return reply({ text: "Say what you're after, like “wooden puzzles for a 4-year-old” or “gifts under Rs 5,000”, and I'll show matching toys right here.", suggestions: [...STARTER_PROMPTS], ...keep });
  }

  const rows = index(products, categories);
  const prev = session.search;
  const more = !!prev && MORE.test(s);
  let search: Search;

  if (more && prev) {
    search = prev;
  } else {
    const next = readSearch(said, categories);
    const topical = next.words.length > 0 || next.categoryIds.length > 0;
    const changesOnly = next.minPrice !== null || next.maxPrice !== null || next.age !== null || next.sort !== "best" || next.sale;
    if (!topical && prev && changesOnly) {
      // a follow-up such as "cheaper" or "under Rs 2,000": keep the topic, change the rest
      search = {
        ...prev,
        minPrice: next.minPrice ?? prev.minPrice,
        maxPrice: next.maxPrice ?? prev.maxPrice,
        age: next.age ?? prev.age,
        sort: next.sort !== "best" ? next.sort : prev.sort,
        sale: next.sale || prev.sale,
      };
    } else {
      // the child's age usually stays the same from one question to the next
      search = { ...next, age: next.age ?? prev?.age ?? null };
    }
  }

  const found = find(search, rows, categories);
  const used = found.search;
  const unseen = more ? found.list.filter((p) => !session.shown.includes(p.id)) : found.list;
  const page = unseen.slice(0, PAGE_SIZE);
  const shown = more ? [...session.shown, ...page.map((p) => p.id)] : page.map((p) => p.id);
  const hasMore = unseen.length > page.length;

  if (!page.length) {
    if (more) {
      return reply({ text: "That's everything I have for this search. Try a different age, budget or toy type.", suggestions: ["Best sellers", "On sale", "Baby toys"], mood: "calm", ...keep });
    }
    return reply({
      text: "I couldn't find a match for that. Try a toy type like blocks or puzzles, an age, or a budget.",
      suggestions: ["Best sellers", "Wooden toys", "Gifts under Rs 5,000"],
      mood: "oops",
      session: { search, shown: [] },
    });
  }

  const age = used.age !== null ? ` for ${childOf(used.age)}` : "";
  const price = priceText(used);
  const lead = more
    ? `Here ${page.length === 1 ? "is one more" : `are ${page.length} more`}.`
    : `Here ${page.length === 1 ? "is 1" : `are ${page.length}`} ${topicText(used, categories)}${age}${price ? ` ${price}` : ""}${used.sale ? " on sale" : ""}.`;
  const pick = more ? "" : ` My pick is ${page[0].name} at ${formatPKR(unit(page[0]))}.`;

  return reply({
    text: `${found.note ? `${found.note} ` : ""}${lead}${pick}`,
    productIds: page.map((p) => p.id),
    pickId: more ? undefined : page[0].id,
    hasMore,
    understood: understood(used, categories),
    suggestions: [hasMore ? "Show more" : "", used.sort === "cheapest" ? "" : "Cheaper", used.sale ? "" : "On sale", "Best sellers"].filter(Boolean).slice(0, 3),
    mood: "happy",
    session: { search: used, shown },
  });
};
