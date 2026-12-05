import { handle, ok } from "@/server/http";
import { getMyOrder } from "@/server/orders";
import { requireUser } from "@/server/session";

/** One of the signed-in customer's own orders. */
export const GET = handle(async (_req, ctx) => {
  const user = await requireUser();
  const order = await getMyOrder(String((await ctx.params).id), { uid: user.uid, email: user.email, emailVerified: user.emailVerified });
  return ok({ order });
});
