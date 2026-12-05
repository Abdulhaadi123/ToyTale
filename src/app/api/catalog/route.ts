import { getCatalog } from "@/server/catalog";
import { handle, ok } from "@/server/http";

/** The public product list (published products only), the same data the shop pages are built from. Browsers always check for a fresh copy; only shared caches (the CDN) may keep it for a few seconds. */
export const GET = handle(async () => ok({ products: (await getCatalog()).products }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=30, must-revalidate" } }), { allowWhenOff: true });
