import { adminHandle } from "@/server/admin-route";
import { revalidateCatalog } from "@/server/catalog";
import { couponPatchSchema, deleteCoupon, updateCoupon } from "@/server/coupons";
import { ok, readBody } from "@/server/http";

const codeOf = async (ctx: { params: Promise<Record<string, string | string[]>> }) => decodeURIComponent(String((await ctx.params).code));

export const PATCH = adminHandle(async (req, ctx) => {
  const patch = await readBody(req, couponPatchSchema);
  const coupon = await updateCoupon(await codeOf(ctx), patch);
  revalidateCatalog();
  return ok({ coupon });
});

export const DELETE = adminHandle(async (_req, ctx) => {
  await deleteCoupon(await codeOf(ctx));
  revalidateCatalog();
  return ok({ ok: true });
});
