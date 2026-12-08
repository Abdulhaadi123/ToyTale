import { after } from "next/server";
import { emailKindForStatus } from "@/lib/commerce/order-email";
import { adminHandle } from "@/server/admin-route";
import { ok, readBody } from "@/server/http";
import { emailCustomer } from "@/server/mail";
import { adminGetOrder, adminOrderPatchSchema, adminUpdateOrderDetailed } from "@/server/orders";

const idOf = async (ctx: { params: Promise<Record<string, string | string[]>> }) => String((await ctx.params).id);

export const GET = adminHandle(async (_req, ctx) => ok({ order: await adminGetOrder(await idOf(ctx)) }));

/**
 * Move an order along (confirmed, packed, shipped, out for delivery, delivered, cancelled) or change its payment status.
 * The customer is emailed when it ships, goes out for delivery, is delivered or is cancelled, and only when the status really changed.
 */
export const PATCH = adminHandle(async (req, ctx) => {
  const patch = await readBody(req, adminOrderPatchSchema);
  const { order, statusChanged } = await adminUpdateOrderDetailed(await idOf(ctx), patch);
  const kind = statusChanged ? emailKindForStatus(order.status) : null;
  if (kind) after(() => emailCustomer(kind, order));
  return ok({ order });
});
