import { handle, ok, readBody } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";
import { reviewInputSchema, submitReview } from "@/server/reviews";
import { currentUser } from "@/server/session";

/** A customer's review of a toy. It is stored as "pending" and only shows once the shop owner approves it. */
export const POST = handle(async (req) => {
  await enforceLimit(req, "review", 8, 3600, "You've sent several reviews already. Please try again in a while.");
  const input = await readBody(req, reviewInputSchema);
  const user = await currentUser();
  await submitReview(input, user ? { uid: user.uid } : null);
  return ok({ ok: true }, { status: 201 });
});
