import { adminHandle } from "@/server/admin-route";
import { revalidateCatalog } from "@/server/catalog";
import { couponInputSchema, createCoupon, listCoupons } from "@/server/coupons";
import { ok, readBody } from "@/server/http";

export const GET = adminHandle(async () => ok({ coupons: await listCoupons() }));

export const POST = adminHandle(async (req) => {
  const input = await readBody(req, couponInputSchema);
  const coupon = await createCoupon(input);
  revalidateCatalog();
  return ok({ coupon }, { status: 201 });
});
