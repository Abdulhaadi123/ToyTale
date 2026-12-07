import type { MetadataRoute } from "next";
import { getCatalog } from "@/server/catalog";
import { isBackendConfigured } from "@/server/firebase/config";
import { getSettings } from "@/server/settings";
import { STORIES } from "@/data/stories";
import { getSiteUrl } from "@/lib/site";

type Entry = MetadataRoute.Sitemap[number];

/**
 * Built for each request, not once when the site is deployed: a toy the owner adds in the admin must be listed straight
 * away, and the sitemap is only fetched by search engines now and then. (A copy made at deploy time kept listing only the
 * toys that existed then.) The lists it reads are cached, so this costs next to nothing.
 */
export const dynamic = "force-dynamic";

/**
 * Only pages worth indexing. The cart, checkout, order, account and admin pages are private or
 * personal, so they are left out here and disallowed in robots.txt.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ products: PRODUCTS, categories, collections }, settings] = await Promise.all([getCatalog(), getSettings()]);
  const hidden = isBackendConfigured() ? new Set(settings.hiddenCategories) : new Set<string>();
  const origin = getSiteUrl();
  const entry = (path: string, changeFrequency: Entry["changeFrequency"], priority: number): Entry => ({ url: `${origin}${path}`, changeFrequency, priority });

  return [
    entry("", "daily", 1),
    entry("/shop", "daily", 0.9),
    ...categories.filter((c) => !hidden.has(c.id)).map((c) => entry(`/category/${c.id}`, "weekly", 0.8)),
    ...collections.map((c) => entry(`/collections/${c.id}`, "weekly", 0.7)),
    entry("/collections", "weekly", 0.7),
    ...PRODUCTS.map((p) => entry(`/product/${p.slug}`, "weekly", 0.7)),
    entry("/about", "monthly", 0.6),
    entry("/story", "monthly", 0.6),
    entry("/characters", "monthly", 0.4),
    entry("/world", "monthly", 0.4),
    entry("/gallery", "monthly", 0.4),
    entry("/stories", "monthly", 0.4),
    ...STORIES.map((s) => entry(`/stories/${s.slug}`, "monthly", 0.4)),
    entry("/faq", "monthly", 0.5),
    entry("/contact", "monthly", 0.5),
    entry("/shipping", "monthly", 0.4),
    entry("/returns", "monthly", 0.4),
    entry("/privacy", "yearly", 0.2),
    entry("/terms", "yearly", 0.2),
    entry("/track-order", "yearly", 0.3),
  ];
}
