import { adminAuth } from "@/server/firebase/admin";
import { sendVerificationEmail, signInWithCustomToken } from "@/server/firebase/identity";
import { handle, ok } from "@/server/http";
import { sendAuthEmail } from "@/server/mail";
import { enforceLimit } from "@/server/rate-limit";
import { requireUser } from "@/server/session";

/** Send the "verify your email" link again. */
export const POST = handle(async (req) => {
  const user = await requireUser();
  if (user.emailVerified) return ok({ ok: true, alreadyVerified: true });
  await enforceLimit(req, "verify-email", 4, 3600, "We've already sent a few links. Please check your inbox and spam folder, or try again in an hour.", user.uid);
  if (await sendAuthEmail("verify", user.email)) return ok({ ok: true });
  const token = await (await adminAuth()).createCustomToken(user.uid);
  const { idToken } = await signInWithCustomToken(token);
  await sendVerificationEmail(idToken);
  return ok({ ok: true });
});
