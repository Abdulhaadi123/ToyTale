import { adminAuth } from "@/server/firebase/admin";
import { signInWithPassword } from "@/server/firebase/identity";
import { ApiError, handle, ok, readBody } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";
import { clearSessionCookies, requireUser } from "@/server/session";
import { subscribe, unsubscribe } from "@/server/community";
import { deleteUserDoc, ensureUserDoc, toProfile, updateUserDoc } from "@/server/users";
import { deleteAccountSchema, profilePatchSchema } from "@/lib/account/schemas";

/** The signed-in customer's profile. */
export const GET = handle(async () => {
  const user = await requireUser();
  const doc = await ensureUserDoc(user.uid, { name: user.name, email: user.email });
  return ok({ profile: toProfile(user.uid, doc) });
});

/** Change name, phone or the newsletter choice. */
export const PATCH = handle(async (req) => {
  const user = await requireUser();
  const patch = await readBody(req, profilePatchSchema);
  await ensureUserDoc(user.uid, { name: user.name, email: user.email });
  await updateUserDoc(user.uid, patch);
  if (patch.name) await (await adminAuth()).updateUser(user.uid, { displayName: patch.name });
  if (patch.newsletter !== undefined && user.email) await (patch.newsletter ? subscribe(user.email, "account") : unsubscribe(user.email));
  const doc = await ensureUserDoc(user.uid, { name: user.name, email: user.email });
  return ok({ profile: toProfile(user.uid, doc) });
});

/** Delete the account (asks for the password again). Orders already placed are kept for the shop's records. */
export const DELETE = handle(async (req) => {
  const user = await requireUser();
  await enforceLimit(req, "delete-account", 5, 3600, "Too many attempts. Please try again later.", user.uid);
  const { password } = await readBody(req, deleteAccountSchema);
  try {
    await signInWithPassword(user.email, password);
  } catch {
    throw new ApiError(401, "invalid-credentials", "That password is not right.", { password: "That password is not right." });
  }
  await deleteUserDoc(user.uid);
  await (await adminAuth()).deleteUser(user.uid);
  const res = ok({ ok: true });
  clearSessionCookies(res);
  return res;
});
