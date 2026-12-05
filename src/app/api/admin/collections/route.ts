import { adminHandle } from "@/server/admin-route";
import { collectionInputSchema, collectionsForAdmin, createCollection } from "@/server/collections";
import { ok, readBody } from "@/server/http";

/** Every collection (shipped and the owner's own), shown or switched off. */
export const GET = adminHandle(async () => ok(await collectionsForAdmin()));

/** A new collection. Its web address is made from its name. */
export const POST = adminHandle(async (req) => {
  const input = await readBody(req, collectionInputSchema);
  return ok({ collection: await createCollection(input) }, { status: 201 });
});
