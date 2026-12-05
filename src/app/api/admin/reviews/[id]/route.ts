import * as z from "zod";
import { adminHandle } from "@/server/admin-route";
import { ok, readBody } from "@/server/http";
import { deleteReview, setReviewStatus } from "@/server/reviews";

const idOf = async (ctx: { params: Promise<Record<string, string | string[]>> }) => String((await ctx.params).id);
const schema = z.object({ status: z.enum(["approved", "pending", "hidden"]) });

/** Approve, hide or put back a review. The toy's star rating is recalculated each time. */
export const PATCH = adminHandle(async (req, ctx) => {
  const { status } = await readBody(req, schema);
  return ok({ review: await setReviewStatus(await idOf(ctx), status) });
});

export const DELETE = adminHandle(async (_req, ctx) => {
  await deleteReview(await idOf(ctx));
  return ok({ ok: true });
});
