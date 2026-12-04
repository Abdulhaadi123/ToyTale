import { getCatalog } from "@/server/catalog";
import { handle, ok } from "@/server/http";

/** The public product list (published products only), the same data the shop pages are built from. */
export const GET = handle(async () => ok({ products: (await getCatalog()).products }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }), { allowWhenOff: true });
