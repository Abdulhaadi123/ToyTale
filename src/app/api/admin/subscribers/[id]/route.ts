import { adminHandle } from "@/server/admin-route";
import { removeSubscriber } from "@/server/community";
import { ok } from "@/server/http";

export const DELETE = adminHandle(async (_req, ctx) => {
  await removeSubscriber(String((await ctx.params).id));
  return ok({ ok: true });
});
