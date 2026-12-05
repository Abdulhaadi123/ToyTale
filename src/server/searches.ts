import "server-only";
import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import * as z from "zod";
import { toCsv } from "./csv";
import { db } from "./firebase/admin";
import { ApiError } from "./http";

/**
 * What visitors search for: `searches/{hash of the words}` holds the words, how many times they were searched, how many of
 * those searches found nothing, and a count per day (so the shop owner can look at the last week or month).
 *
 * Nothing about the visitor is kept: no name, email, address, account, IP address or browser details. Searches that look
 * like personal details (an email address, a link, a long number such as a phone or card number) are not saved at all.
 */

const searches = () => db().collection("searches");

export const MAX_TERM = 60;

export interface SearchDoc {
  term: string;
  count: number;
  noResults: number;
  lastResults: number;
  lastAt: string;
  /** per day, "2026-12-05": { n: searches, none: searches that found nothing } */
  daily: Record<string, { n: number; none: number }>;
}

/** The words as they are stored: lower case, one space between words, only letters, numbers and a few joiners. Null = do not save. */
export function normaliseTerm(raw: string): string | null {
  const term = raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'+-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (term.length < 2 || term.length > MAX_TERM) return null;
  if (!/[\p{L}\p{N}]/u.test(term)) return null;
  // the original text, before the symbols were stripped, is what shows an address or a link
  if (/@|https?:|www\.|\.(com|net|org|pk)\b/i.test(raw)) return null;
  // a phone, card or order number: six digits or more in a row (spaces and dashes ignored)
  if (/\d{6,}/.test(term.replace(/[\s-]/g, ""))) return null;
  return term;
}

const idFor = (term: string) => createHash("sha256").update(term).digest("hex").slice(0, 24);

export const searchLogSchema = z.object({
  q: z.string().max(300),
  results: z.number().int().min(0).max(1_000_000),
});

/** Counts one search. Returns false when the words were not worth (or not allowed to be) saved. */
export async function logSearch(raw: string, results: number): Promise<boolean> {
  const term = normaliseTerm(raw);
  if (!term) return false;
  const none = results === 0 ? 1 : 0;
  const now = new Date();
  await searches()
    .doc(idFor(term))
    .set(
      {
        term,
        count: FieldValue.increment(1),
        noResults: FieldValue.increment(none),
        lastResults: results,
        lastAt: now.toISOString(),
        daily: { [now.toISOString().slice(0, 10)]: { n: FieldValue.increment(1), none: FieldValue.increment(none) } },
      },
      { merge: true }
    );
  return true;
}

/* ---------------------------------------------------------------- admin */

export interface SearchRow {
  id: string;
  term: string;
  /** searches in the chosen period */
  count: number;
  /** of those, how many found nothing */
  noResults: number;
  /** how many products the most recent search found */
  lastResults: number;
  lastAt: string;
}

export interface SearchReport {
  days: number;
  rows: SearchRow[];
  totals: { searches: number; terms: number; noResults: number };
}

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

/** The most searched words. `days` = 7, 30 ... or 0 for all time. */
export async function searchReport(days: number): Promise<SearchReport> {
  const all = days <= 0;
  let docs: { id: string; data: SearchDoc }[];
  if (all) {
    const snap = await searches().orderBy("count", "desc").limit(1000).get();
    docs = snap.docs.map((d) => ({ id: d.id, data: d.data() as SearchDoc }));
  } else {
    const since = new Date(Date.now() - days * 86_400_000);
    const snap = await searches().where("lastAt", ">=", since.toISOString()).orderBy("lastAt", "desc").limit(5000).get();
    docs = snap.docs.map((d) => ({ id: d.id, data: d.data() as SearchDoc }));
  }
  const first = all ? "" : dayKey(new Date(Date.now() - (days - 1) * 86_400_000));
  const rows: SearchRow[] = [];
  for (const { id, data } of docs) {
    let count = 0;
    let noResults = 0;
    if (all) {
      count = data.count ?? 0;
      noResults = data.noResults ?? 0;
    } else {
      for (const [day, v] of Object.entries(data.daily ?? {})) {
        if (day >= first) {
          count += v.n ?? 0;
          noResults += v.none ?? 0;
        }
      }
    }
    if (count > 0) rows.push({ id, term: data.term, count, noResults, lastResults: data.lastResults ?? 0, lastAt: data.lastAt });
  }
  rows.sort((a, b) => b.count - a.count || (a.lastAt < b.lastAt ? 1 : -1));
  const top = rows.slice(0, 300);
  return {
    days: all ? 0 : days,
    rows: top,
    totals: { searches: rows.reduce((n, r) => n + r.count, 0), terms: rows.length, noResults: rows.reduce((n, r) => n + r.noResults, 0) },
  };
}

export async function removeSearch(id: string): Promise<void> {
  const ref = searches().doc(id);
  if (!(await ref.get()).exists) throw new ApiError(404, "not-found", "That search is no longer in the list.");
  await ref.delete();
}

/** Empties the whole list. Returns how many words were removed. */
export async function clearSearches(): Promise<number> {
  let removed = 0;
  for (;;) {
    const snap = await searches().limit(400).get();
    if (snap.empty) break;
    const batch = db().batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    removed += snap.size;
    if (snap.size < 400) break;
  }
  return removed;
}

export function searchesCsv(report: SearchReport): string {
  return toCsv(
    ["search", "times searched", "found nothing", "products found last time", "last searched"],
    report.rows.map((r) => [r.term, r.count, r.noResults, r.lastResults, r.lastAt.slice(0, 10)])
  );
}
