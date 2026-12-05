import { adminHandle } from "@/server/admin-route";
import { ok } from "@/server/http";
import { removeSearch } from "@/server/searches";

export const DELETE = adminHandle(async (_req, ctx) => {
  await removeSearch(String((await ctx.params).id));
  return ok({ ok: true });
});
