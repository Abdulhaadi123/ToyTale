import type { ProductSummary } from "@/data/catalog";
import { formatPKR } from "@/lib/format";
import { forSpeech } from "./brain";

/*
 * Tally walks the shopper through the toys she found, one at a time: the panel shows one toy, she talks about it, then
 * the next toy slides in while she starts on the one after. This file turns an answer into that list of stops, so the
 * screen (which line to show, which toy is in front) and her voice (what to say) read from the same place.
 *
 * A real AI brain needs nothing from here: it returns the same `BrainReply` as before and the stops are built from it.
 */

/** One step of the walk-through. */
export interface TourStop {
  /** the toy in front while this is said; null when the answer has no toys */
  productId: string | null;
  /** what she writes in her speech balloon */
  line: string;
  /** what she says aloud */
  speech: string;
}

/** The part of an answer the tour needs (a stored `AssistantMessage` and a `BrainReply` both fit). */
export interface TourSource {
  text: string;
  speech?: string;
  productIds?: string[];
  pickId?: string;
}

const unit = (p: ProductSummary) => p.salePrice ?? p.price;

/** "6m – 3 yrs" is said "6 months to 3 years", "8+ yrs" is said "8 years and up". */
export function spokenAge(label: string): string {
  return label
    .replace(/(\d+(?:\.\d+)?)\s*m\b(?!\w)/gi, "$1 months")
    .replace(/(\d+(?:\.\d+)?)\+\s*(?:yrs?|years?)/i, "$1 years and up")
    .replace(/\b(?:yrs|yr)\b/gi, "years")
    .replace(/\s*[–—-]\s*/g, " to ")
    .replace(/\s+/g, " ")
    .trim();
}

/** How she introduces a toy: "Next, the …", "Then the …", "And last, the …". */
export type Lead = "First" | "Next" | "Then" | "Last";

const LEADS: Record<Lead, string> = { First: "First, the", Next: "Next, the", Then: "Then the", Last: "And last, the" };

/** One toy in a sentence or two: its name, what it costs (and what it cost before, when it is on sale) and the ages. */
export function describeToy(p: ProductSummary, lead: Lead): { line: string; speech: string } {
  const price = p.salePrice ? `on sale at ${formatPKR(p.salePrice)}, down from ${formatPKR(p.price)}` : `at ${formatPKR(unit(p))}`;
  const head = `${LEADS[lead]} ${p.name}, ${price}.`;
  return {
    line: `${head} For ages ${p.ageLabel}.`,
    speech: `${forSpeech(head)} For ages ${spokenAge(p.ageLabel)}.`,
  };
}

/**
 * The stops for one answer, in the order the toys are shown (her pick first). The first stop is her answer itself;
 * every other toy gets a short stop of its own. An answer without a pick (for example "show more") describes its
 * first toy inside the first stop, so every toy is introduced exactly once. An answer without toys is a single stop.
 * Ids that are no longer in the catalogue are skipped.
 */
export function buildTour(source: TourSource, byId: ReadonlyMap<string, ProductSummary>): TourStop[] {
  const answer = { line: source.text, speech: source.speech ?? forSpeech(source.text) };
  const items = (source.productIds ?? [])
    .map((id) => byId.get(id))
    .filter((p): p is ProductSummary => !!p)
    .sort((a, b) => Number(b.id === source.pickId) - Number(a.id === source.pickId));
  if (items.length === 0) return [{ productId: null, ...answer }];

  const first = items[0];
  const opening =
    source.pickId === first.id
      ? answer
      : (() => {
          const d = describeToy(first, "First");
          return { line: `${answer.line} ${d.line}`, speech: `${answer.speech} ${d.speech}` };
        })();

  const rest = items.slice(1);
  return [
    { productId: first.id, ...opening },
    ...rest.map((p, i): TourStop => ({ productId: p.id, ...describeToy(p, rest.length > 1 && i === rest.length - 1 ? "Last" : i === 0 ? "Next" : "Then") })),
  ];
}
