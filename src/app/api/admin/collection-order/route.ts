import { adminHandle } from "@/server/admin-route";
import { collectionOrderSchema, reorderCollections } from "@/server/collections";
import { ok, readBody } from "@/server/http";

/** The order the collections are shown in. */
export const PUT = adminHandle(async (req) => {
  const { ids } = await readBody(req, collectionOrderSchema);
  await reorderCollections(ids);
  return ok({ ok: true });
});
