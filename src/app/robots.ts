import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // private and personal pages, plus the demo admin and the contact API
        disallow: ["/api/", "/admin", "/account", "/cart", "/checkout", "/order-confirmation", "/wishlist", "/compare", "/login", "/register", "/forgot-password"],
      },
    ],
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
