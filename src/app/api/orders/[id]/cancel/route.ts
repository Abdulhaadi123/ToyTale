import { after } from "next/server";
import * as z from "zod";
import { handle, ok, readBody } from "@/server/http";
import { emailCustomer } from "@/server/mail";
import { cancelOrderDetailed } from "@/server/orders";
import { enforceLimit } from "@/server/rate-limit";
import { currentUser } from "@/server/session";

const schema = z.object({ contact: z.string().trim().max(160).optional() });

/**
 * Cancel an order that has not been packed yet. The signed-in customer who placed it can; a guest proves it is theirs
 * with the email or mobile number used at checkout. The stock goes back on the shelf.
 */
export const POST = handle(async (req, ctx) => {
  await enforceLimit(req, "cancel", 20, 3600, "Too many attempts. Please try again in a while.");
  const { contact } = await readBody(req, schema);
  const id = String((await ctx.params).id);
  const user = await currentUser();
  const { order, changed } = user
    ? await cancelOrderDetailed(id, { kind: "owner", viewer: { uid: user.uid, email: user.email, emailVerified: user.emailVerified } }).catch(async (e) => {
        // a signed-in person cancelling a guest order they can prove is theirs
        if (contact) return cancelOrderDetailed(id, { kind: "guest", contact });
        throw e;
      })
    : await cancelOrderDetailed(id, { kind: "guest", contact: contact ?? "" });
  // only the call that really cancelled it emails the customer (a second click changes nothing)
  if (changed) after(() => emailCustomer("cancelled", order));
  return ok({ order });
});
