import { adminHandle } from "@/server/admin-route";
import { collectionPatchSchema, removeCollection, updateCollection } from "@/server/collections";
import { ok, readBody } from "@/server/http";

/** Change a collection's words, picture, colours or toys, or switch it on or off. */
export const PUT = adminHandle(async (req, ctx) => {
  const patch = await readBody(req, collectionPatchSchema);
  await updateCollection(String((await ctx.params).id), patch);
  return ok({ ok: true });
});

/** Deletes a collection the owner made, or puts a shipped collection back to normal. */
export const DELETE = adminHandle(async (_req, ctx) => ok({ ok: true, result: await removeCollection(String((await ctx.params).id)) }));
