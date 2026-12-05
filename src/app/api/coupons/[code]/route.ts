import { checkCoupon } from "@/server/coupons";
import { handle, ok } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";

/** A coupon a shopper typed in, if it can be used right now (its rules, never its usage). The order is re-checked when it is placed. */
export const GET = handle(async (req, ctx) => {
  await enforceLimit(req, "coupon", 40, 600, "Too many codes tried. Please wait a few minutes and try again.");
  const coupon = await checkCoupon(decodeURIComponent(String((await ctx.params).code)));
  return ok({ coupon });
});
