import { adminHandle } from "@/server/admin-route";
import { isContentKey } from "@/data/content";
import { resetContent, saveContent, schemaFor } from "@/server/content";
import { ApiError, ok, readBody } from "@/server/http";

function keyOf(raw: string) {
  if (!isContentKey(raw)) throw new ApiError(404, "not-found", "That page text does not exist.");
  return raw;
}

/** Saves one part of the page text (home opening, FAQ, a policy, footer links). The page shows it straight away. */
export const PUT = adminHandle(async (req, ctx) => {
  const key = keyOf(String((await ctx.params).key));
  const data = await readBody(req, schemaFor(key));
  await saveContent(key, data);
  return ok({ ok: true, data });
});

/** Goes back to the wording that ships with the shop. */
export const DELETE = adminHandle(async (_req, ctx) => {
  await resetContent(keyOf(String((await ctx.params).key)));
  return ok({ ok: true });
});
