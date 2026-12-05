import { adminHandle } from "@/server/admin-route";
import { categoryPatchSchema, removeCategory, updateCategory } from "@/server/categories";
import { ok, readBody } from "@/server/http";

/** Change a category's name, line, buying guide, picture or colours. */
export const PUT = adminHandle(async (req, ctx) => {
  const patch = await readBody(req, categoryPatchSchema);
  await updateCategory(String((await ctx.params).id), patch);
  return ok({ ok: true });
});

/** Deletes a category the owner made (when no toy is in it), or puts a shipped category back to normal. */
export const DELETE = adminHandle(async (_req, ctx) => ok({ ok: true, result: await removeCategory(String((await ctx.params).id)) }));
