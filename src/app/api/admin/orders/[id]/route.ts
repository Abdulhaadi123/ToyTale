import { adminHandle } from "@/server/admin-route";
import { ok, readBody } from "@/server/http";
import { adminGetOrder, adminOrderPatchSchema, adminUpdateOrder } from "@/server/orders";

const idOf = async (ctx: { params: Promise<Record<string, string | string[]>> }) => String((await ctx.params).id);

export const GET = adminHandle(async (_req, ctx) => ok({ order: await adminGetOrder(await idOf(ctx)) }));

/** Move an order along (confirmed, packed, shipped, delivered, cancelled) or change its payment status. */
export const PATCH = adminHandle(async (req, ctx) => {
  const patch = await readBody(req, adminOrderPatchSchema);
  return ok({ order: await adminUpdateOrder(await idOf(ctx), patch) });
});
