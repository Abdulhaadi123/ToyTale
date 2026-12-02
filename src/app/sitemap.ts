import type { MetadataRoute } from "next";
import { STORIES } from "@/data/stories";
import { TOY_CATALOG } from "@/data/toys";
import { getSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteUrl();
  const staticRoutes = ["", "/toys", "/characters", "/world", "/our-story", "/stories", "/gallery", "/faq", "/contact"];
  const urls = [
    ...staticRoutes,
    ...TOY_CATALOG.map((t) => `/toys/${t.slug}`),
    ...STORIES.map((s) => `/stories/${s.slug}`),
  ];
  return urls.map((path) => ({
    url: `${origin}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path.split("/").length > 2 ? 0.6 : 0.8,
  }));
}
