import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import * as z from "zod";
import { CONTENT_KEYS, TOKEN_HELP, contentTokens, withContent, type ContentKey, type PolicyContent, type PolicyId, type SiteContent } from "@/data/content";
import { defaultContent } from "@/data/content-defaults";
import { safeHref } from "@/lib/richtext";
import { CACHE_SECONDS } from "./catalog";
import { db } from "./firebase/admin";
import { isBackendConfigured } from "./firebase/config";
import { ApiError } from "./http";
import { getSettings } from "./settings";

/**
 * The words on the pages the owner changes (home opening, FAQ, policies, footer links). Each part lives in its own
 * Firestore document, `content/{key}`, so editing one never touches another. Whatever is not saved falls back to the
 * wording that ships with the shop, so a page is never empty.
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

/** The shipped wording with whatever the owner saved on top. A saved part that no longer fits the rules is ignored. */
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

interface ContentDoc {
  data: unknown;
  updatedAt: string;
}

async function readSavedFresh(): Promise<Record<string, ContentDoc>> {
  const snap = await db().collection("content").get();
  return Object.fromEntries(snap.docs.map((d) => [d.id, d.data() as ContentDoc]));
}

const readSaved = unstable_cache(async () => readSavedFresh(), ["site-content-v1"], { tags: [CONTENT_TAG], revalidate: CACHE_SECONDS });

/** What the site shows now: the owner's saved wording, or the shipped wording where nothing is saved. */
export async function getContent(): Promise<SiteContent> {
  const live = isBackendConfigured();
  if (!live) return defaultContent(false);
  try {
    const saved = await readSaved();
    return mergeContent(true, Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, v.data])));
  } catch (e) {
    console.error("[content] could not read the saved page text; using the shipped wording:", e);
    return defaultContent(true);
  }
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
  return {
    content: mergeContent(true, Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, v.data]))),
    defaults: defaultContent(true),
    saved: Object.fromEntries(CONTENT_KEYS.filter((k) => saved[k]).map((k) => [k, saved[k].updatedAt])),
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

export async function resetContent(key: ContentKey): Promise<void> {
  const ref = db().collection("content").doc(key);
  if (!(await ref.get()).exists) throw new ApiError(404, "not-found", "That text has not been changed, so there is nothing to reset.");
  await ref.delete();
  revalidateContent();
}

