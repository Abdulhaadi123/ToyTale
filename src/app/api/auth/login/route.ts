import { adminAuth } from "@/server/firebase/admin";
import { signInWithPassword } from "@/server/firebase/identity";
import { handle, ok, readBody } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";
import { mintSession, roleFor, setSessionCookies } from "@/server/session";
import { ensureUserDoc, toProfile } from "@/server/users";
import { loginSchema } from "@/lib/account/schemas";

/** Check the email and password with Firebase, then set the session cookie. */
export const POST = handle(async (req) => {
  await enforceLimit(req, "login", 20, 600, "Too many sign-in attempts. Please wait a few minutes and try again.");
  const { email, password } = await readBody(req, loginSchema);
  await enforceLimit(req, "login-account", 8, 600, "Too many sign-in attempts for this account. Please wait a few minutes.", email);

  const signedIn = await signInWithPassword(email, password);
  const user = await (await adminAuth()).getUser(signedIn.localId);
  const doc = await ensureUserDoc(user.uid, { name: user.displayName ?? "", email });
  const session = await mintSession(signedIn.idToken);
  const res = ok({
    user: { uid: user.uid, email, name: doc.name || user.displayName || "", emailVerified: user.emailVerified, role: roleFor(email, user.emailVerified, user.customClaims) },
    profile: toProfile(user.uid, doc),
  });
  setSessionCookies(res, session);
  return res;
});
