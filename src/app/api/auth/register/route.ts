import { subscribe } from "@/server/community";
import { adminAuth } from "@/server/firebase/admin";
import { sendVerificationEmail, signInWithPassword } from "@/server/firebase/identity";
import { ApiError, handle, ok, readBody } from "@/server/http";
import { sendAuthEmail } from "@/server/mail";
import { enforceLimit } from "@/server/rate-limit";
import { mintSession, roleFor, setSessionCookies } from "@/server/session";
import { createUserDoc, toProfile } from "@/server/users";
import { registerSchema } from "@/lib/account/schemas";

/** Create an account (email + password), save the profile, send the "verify your email" link and sign the person in. */
export const POST = handle(async (req) => {
  await enforceLimit(req, "register", 8, 3600, "Too many sign-ups from this connection. Please try again in a while.");
  const input = await readBody(req, registerSchema);

  let uid: string;
  try {
    const created = await (await adminAuth()).createUser({ email: input.email, password: input.password, displayName: input.name, emailVerified: false });
    uid = created.uid;
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "auth/email-already-exists") {
      throw new ApiError(409, "email-exists", "An account with this email already exists. Try logging in.", { email: "This email is already registered." });
    }
    if (code === "auth/invalid-email") throw new ApiError(422, "invalid", "Please enter a valid email address.", { email: "Please enter a valid email address." });
    if (code === "auth/invalid-password") throw new ApiError(422, "invalid", "Please choose a stronger password.", { password: "Use at least 8 characters." });
    throw e;
  }

  const doc = await createUserDoc(uid, { name: input.name, email: input.email, phone: input.phone, newsletter: !!input.newsletter });
  if (input.newsletter) await subscribe(input.email, "account");
  const signedIn = await signInWithPassword(input.email, input.password);
  try {
    // our own email through Resend when it is set up; otherwise (or if that fails) Firebase's plain one
    if (!(await sendAuthEmail("verify", input.email, input.name))) await sendVerificationEmail(signedIn.idToken);
  } catch (e) {
    // the account is made and works; the person can ask for another link later
    console.error("[auth] could not send the verification email:", e);
  }
  const session = await mintSession(signedIn.idToken);
  const res = ok(
    { user: { uid, email: input.email, name: input.name, emailVerified: false, role: roleFor(input.email, false) }, profile: toProfile(uid, doc) },
    { status: 201 }
  );
  setSessionCookies(res, session);
  return res;
});
