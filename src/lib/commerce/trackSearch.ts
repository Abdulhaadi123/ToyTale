import { clientIsLive } from "./registry";

/**
 * Tells the shop what visitors search for, so the owner can see it in the admin (Searches). Only the words and how many
 * toys they found are sent, nothing about the visitor. It does nothing in the offline demo.
 *
 * A word is counted once per browser visit (so refreshing, sorting or filtering the results does not count again), and it
 * is sent after a short pause so the number of toys found is the settled one. Failures are ignored: tracking must never
 * get in the way of searching.
 */
const SEEN_KEY = "tt-searched";
const DELAY_MS = 700;
const pending = new Map<string, { results: number }>();

function seenBefore(term: string): boolean {
  try {
    const seen: string[] = JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]");
    return seen.includes(term);
  } catch {
    return false;
  }
}

function remember(term: string): void {
  try {
    const seen: string[] = JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]");
    sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen, term].slice(-50)));
  } catch {
    /* private mode: the word may be counted again, which is harmless */
  }
}

export function trackSearch(raw: string, results: number): void {
  if (typeof window === "undefined" || !clientIsLive()) return;
  const term = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (term.length < 2 || term.length > 60 || seenBefore(term)) return;

  const waiting = pending.get(term);
  if (waiting) {
    waiting.results = results; // same word again within the pause: keep the latest count
    return;
  }
  const entry = { results };
  pending.set(term, entry);
  setTimeout(() => {
    pending.delete(term);
    remember(term);
    void fetch("/api/search/log", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ q: term, results: entry.results }),
      keepalive: true,
    }).catch(() => {});
  }, DELAY_MS);
}
