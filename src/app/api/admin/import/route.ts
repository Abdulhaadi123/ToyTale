import * as z from "zod";
import { adminHandle } from "@/server/admin-route";
import { revalidateCatalog } from "@/server/catalog";
import { revalidateCategories } from "@/server/categories";
import { revalidateCollections } from "@/server/collections";
import { revalidateContent } from "@/server/content";
import { ok, readBody } from "@/server/http";
import { importStarterData } from "@/server/seed";
import { SETTINGS_TAG } from "@/server/settings";
import { revalidateTag } from "next/cache";

const schema = z.object({ samples: z.boolean().default(true), overwrite: z.boolean().default(false), toys: z.enum(["all", "story"]).default("all") });

/**
 * One-time import of the starter products, coupons and settings into Firestore. Running it again never undoes edits unless
 * "overwrite" is on. `toys: "story"` is a clean start: only the six story toys, no sample coupons, no made-up ratings.
 */
export const POST = adminHandle(async (req, _ctx, admin) => {
  const options = await readBody(req, schema);
  const result = await importStarterData(options, admin.email);
  revalidateCategories();
  revalidateCollections();
  revalidateContent();
  revalidateCatalog();
  revalidateTag(SETTINGS_TAG, { expire: 0 });
  return ok({ result });
});
