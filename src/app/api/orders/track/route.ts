import { handle, ok, readBody } from "@/server/http";
import { trackOrder, trackSchema } from "@/server/orders";
import { enforceLimit } from "@/server/rate-limit";

/** Find an order by its number plus the email or mobile number used at checkout. A wrong number and a wrong contact look the same. */
export const POST = handle(async (req) => {
  await enforceLimit(req, "track", 15, 600, "Too many attempts. Please wait a few minutes and try again.");
  const { number, contact } = await readBody(req, trackSchema);
  const order = await trackOrder(number, contact);
  return ok({ order });
});
