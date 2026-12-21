import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import * as z from "zod";
import { CONTENT_KEYS, TOKEN_HELP, contentTokens, contentValue, withContent, type ContentKey, type PolicyContent, type PolicyId, type SiteContent } from "@/data/content";
import { defaultContent } from "@/data/content-defaults";
import { safeHref } from "@/lib/richtext";
import { CACHE_SECONDS } from "./cache";
import { db } from "./firebase/admin";
import { isBackendConfigured } from "./firebase/config";
import { ApiError } from "./http";
import { getSettings } from "./settings";

/**
 * The words on the pages the owner changes (home opening, FAQ, policies, footer links). Each part lives in its own
 * Firestore document, `content/{key}`, so editing one never touches another. With Firebase on, Firestore is where the
 * words come from: the starter wording in src/data/content-defaults.ts is copied into it once (`seedStarterContent`) and
 * is used directly only by the browser-only demo. A saved part that is damaged is logged and shown with the starter
 * wording, so one bad record never leaves a page empty. The `_meta` document holds the `seeded` mark.
 */

export const CONTENT_TAG = "content";

/* ---------------------------------------------------------------- what may be saved */

const text = (max: number) => z.string().trim().max(max);
const href = z
  .string()
  .trim()
  .min(1, "Add a link.")
  .max(300)
  .refine((h) => safeHref(h) !== null, "Use a page on this site (starting with /), a web address (https://…), mailto: or tel:.");
const link = z.object({ label: text(60).min(1, "Add the link's words."), href });
const productId = z.string().trim().min(1).max(80);

export const heroSchema = z.object({
  eyebrow: text(90),
  title: text(90).min(3, "Add a headline."),
  subtitle: text(240),
  primaryLabel: text(30).min(1, "Add the button's words."),
  primaryHref: href,
  secondaryLabel: text(30),
  chips: z.array(text(50).min(1)).max(3),
  picks: z.array(productId).max(3),
});

export const featuredSchema = z.object({
  eyebrow: text(60),
  title: text(90).min(2, "Add a heading."),
  buttonLabel: text(30).min(1, "Add the button's words."),
  productIds: z.array(productId).max(12),
});

export const linksSchema = z.object({
  shop: z.array(link).max(12),
  care: z.array(link).max(12),
  company: z.array(link).max(12),
  popularSearches: z.array(text(40).min(1)).max(12),
  footerBlurb: text(300),
});

export const faqSchema = z
  .array(
    z.object({
      title: text(80).min(1, "Give the group a name."),
      items: z.array(z.object({ q: text(200).min(1, "Write the question."), a: text(3000).min(1, "Write the answer.") })).min(1, "A group needs at least one question.").max(40),
    })
  )
  .min(1, "Keep at least one group.")
  .max(12);

const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "section";

/** Every section gets a link-friendly id (kept when it already has one), unique within its page. */
function withIds<T extends { id?: string; title: string }>(sections: T[]): (T & { id: string })[] {
  const used = new Set<string>();
  return sections.map((s) => {
    const base = slug(s.id || s.title);
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return { ...s, id };
  });
}

const policySchema = z
  .object({
    intro: text(300),
    sections: z.array(z.object({ id: text(60).optional(), title: text(120).min(1, "Give the section a title."), body: text(8000).min(1, "Write something here, or remove the section.") })).min(1, "Keep at least one section.").max(20),
  })
  .transform((p): PolicyContent => ({ intro: p.intro, sections: withIds(p.sections) }));

export const CONTENT_SCHEMAS = {
  hero: heroSchema,
  featured: featuredSchema,
  links: linksSchema,
  faq: faqSchema,
  "policy-shipping": policySchema,
  "policy-returns": policySchema,
  "policy-privacy": policySchema,
  "policy-terms": policySchema,
} as const satisfies Record<ContentKey, z.ZodType>;

/* ---------------------------------------------------------------- reading */

/** The saved wording, part by part. A saved part that is missing or no longer fits the rules is shown with the starter wording (and logged). */
export function mergeContent(live: boolean, saved: Partial<Record<string, unknown>>): SiteContent {
  let out = defaultContent(live);
  for (const key of CONTENT_KEYS) {
    if (!(key in saved)) continue;
    const parsed = CONTENT_SCHEMAS[key].safeParse(saved[key]);
    if (parsed.success) out = withContent(out, key, parsed.data);
    else console.error(`[content] the saved "${key}" is not valid and was ignored:`, parsed.error.issues[0]?.message);
  }
  return out;
}

export interface ContentDoc {
  data: unknown;
  updatedAt: string;
}

const META_DOC = "_meta";
const toDocs = (docs: { id: string; data: () => unknown }[]): Record<string, ContentDoc> =>
  Object.fromEntries(docs.filter((d) => d.id !== META_DOC).map((d) => [d.id, d.data() as ContentDoc]));

/**
 * Copies the starter wording into Firestore, once. A part that is already saved (the owner may have edited some before
 * this change) is kept; the others are added. The `seeded` mark on the `_meta` document makes this run only once.
 */
export async function seedStarterContent(): Promise<Record<string, ContentDoc>> {
  return db().runTransaction(async (tx) => {
    const col = db().collection("content");
    const snap = await tx.get(col);
    const current = toDocs(snap.docs);
    if (snap.docs.some((d) => d.id === META_DOC && d.data().seeded === true)) return current;
    const starter = defaultContent(true);
    const now = new Date().toISOString();
    for (const key of CONTENT_KEYS) {
      if (key in current && CONTENT_SCHEMAS[key].safeParse(current[key].data).success) continue;
      const doc: ContentDoc = { data: contentValue(starter, key), updatedAt: now };
      tx.set(col.doc(key), doc);
      current[key] = doc;
    }
    tx.set(col.doc(META_DOC), { seeded: true });
    return current;
  });
}

async function readSavedFresh(): Promise<Record<string, ContentDoc>> {
  const snap = await db().collection("content").get();
  if (!snap.docs.some((d) => d.id === META_DOC && d.data().seeded === true)) return seedStarterContent();
  return toDocs(snap.docs);
}

const readSaved = unstable_cache(async () => readSavedFresh(), ["site-content-v2"], { tags: [CONTENT_TAG], revalidate: CACHE_SECONDS });

/** Is this saved part still the starter wording? (Compared the way it is shown, so ids added by the rules do not count.) */
function isStarter(key: ContentKey, data: unknown, starter: SiteContent): boolean {
  const a = CONTENT_SCHEMAS[key].safeParse(data);
  const b = CONTENT_SCHEMAS[key].safeParse(contentValue(starter, key));
  return a.success && b.success && JSON.stringify(a.data) === JSON.stringify(b.data);
}

/** What the site shows now: the saved wording from the database (the demo shows the starter wording). */
export async function getContent(): Promise<SiteContent> {
  const live = isBackendConfigured();
  if (!live) return defaultContent(false);
  // A failed read is thrown, not answered with the starter wording: the platform then keeps the last good page.
  const saved = await readSaved();
  return mergeContent(true, Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, v.data])));
}

/** One policy page's words, ready for display: the {{placeholders}} are not filled in yet. */
export async function getPolicy(id: PolicyId): Promise<PolicyContent> {
  return (await getContent()).policies[id];
}

export function revalidateContent(): void {
  revalidateTag(CONTENT_TAG, { expire: 0 });
}

/* ---------------------------------------------------------------- admin */

export interface ContentAdminView {
  content: SiteContent;
  defaults: SiteContent;
  /** which parts the owner has changed, and when */
  saved: Partial<Record<ContentKey, string>>;
  tokens: { name: string; label: string; value: string }[];
}

export async function contentForAdmin(): Promise<ContentAdminView> {
  const [saved, settings] = await Promise.all([readSavedFresh(), getSettings()]);
  const tokens = contentTokens(settings, true);
  const defaults = defaultContent(true);
  return {
    content: mergeContent(true, Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, v.data]))),
    defaults,
    // the parts the owner has changed: everything is saved now, so "changed" means "different from the starter wording"
    saved: Object.fromEntries(CONTENT_KEYS.filter((k) => saved[k] && !isStarter(k, saved[k].data, defaults)).map((k) => [k, saved[k].updatedAt])),
    tokens: TOKEN_HELP.map((t) => ({ ...t, value: tokens[t.name] ?? "" })),
  };
}

export function schemaFor(key: ContentKey): z.ZodType {
  return CONTENT_SCHEMAS[key];
}

export async function saveContent(key: ContentKey, data: unknown): Promise<void> {
  await db().collection("content").doc(key).set({ data, updatedAt: new Date().toISOString() } satisfies ContentDoc);
  revalidateContent();
}

/** Puts the starter wording back into a part the owner has changed. */
export async function resetContent(key: ContentKey): Promise<void> {
  const ref = db().collection("content").doc(key);
  const snap = await ref.get();
  const starter = defaultContent(true);
  if (!snap.exists || isStarter(key, (snap.data() as ContentDoc).data, starter)) throw new ApiError(404, "not-found", "That text has not been changed, so there is nothing to reset.");
  await ref.set({ data: contentValue(starter, key), updatedAt: new Date().toISOString() } satisfies ContentDoc);
  revalidateContent();
}
