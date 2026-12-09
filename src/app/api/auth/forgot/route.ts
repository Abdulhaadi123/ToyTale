import { IdentityError, sendPasswordResetEmail } from "@/server/firebase/identity";
import { handle, ok, readBody } from "@/server/http";
import { sendAuthEmail } from "@/server/mail";
import { enforceLimit } from "@/server/rate-limit";
import { forgotSchema } from "@/lib/account/schemas";

/** Email a password-reset link. Always answers the same, so nobody can use it to find out who has an account. */
export const POST = handle(async (req) => {
  await enforceLimit(req, "forgot", 6, 3600, "Too many reset requests. Please try again in a while.");
  const { email } = await readBody(req, forgotSchema);
  // our own email through Resend when it is set up; otherwise (or if that fails) Firebase's plain one
  if (await sendAuthEmail("reset", email)) return ok({ ok: true });
  try {
    await sendPasswordResetEmail(email);
  } catch (e) {
    // an unknown address looks exactly like success from outside; real problems are logged
    if (!(e instanceof IdentityError) || (e.code !== "invalid-credentials" && e.code !== "unknown" && e.code !== "invalid-email")) throw e;
    if (e.code === "unknown") console.error("[auth] password reset failed:", e.raw);
  }
  return ok({ ok: true });
});
