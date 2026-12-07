import { adminAuth } from "@/server/firebase/admin";
import { signInWithPassword } from "@/server/firebase/identity";
import { ApiError, handle, ok, readBody } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";
import { mintSession, requireUser, setSessionCookies } from "@/server/session";
import { changePasswordSchema } from "@/lib/account/schemas";

/** Change the password: checks the current one, signs out every other device, and keeps this one signed in. */
export const POST = handle(async (req) => {
  const user = await requireUser();
  await enforceLimit(req, "change-password", 8, 3600, "Too many attempts. Please try again later.", user.uid);
  const { currentPassword, newPassword } = await readBody(req, changePasswordSchema);
  try {
    await signInWithPassword(user.email, currentPassword);
  } catch {
    throw new ApiError(401, "invalid-credentials", "Your current password is not right.", { currentPassword: "Your current password is not right." });
  }
  const auth = await adminAuth();
  await auth.updateUser(user.uid, { password: newPassword });
  await auth.revokeRefreshTokens(user.uid);
  const fresh = await signInWithPassword(user.email, newPassword);
  const session = await mintSession(fresh.idToken);
  const res = ok({ ok: true });
  setSessionCookies(res, session);
  return res;
});
