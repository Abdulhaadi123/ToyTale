import { newsletterSchema, subscribe } from "@/server/community";
import { handle, ok, readBody } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";

/** Join the mailing list. Joining twice is fine. */
export const POST = handle(async (req) => {
  await enforceLimit(req, "newsletter", 10, 3600, "Too many sign-ups from here. Please try again in a while.");
  const { email, website } = await readBody(req, newsletterSchema);
  if (!website) await subscribe(email, "footer"); // a bot filled the hidden field: say thanks, store nothing
  return ok({ ok: true });
});
