import { cookies } from "next/headers";
import { handle, ok } from "@/server/http";
import { clearSessionCookies, currentUser, HINT_COOKIE, SESSION_COOKIE } from "@/server/session";
import { ensureUserDoc, toProfile } from "@/server/users";

/** Who is signed in? Called once when a page loads and the "tt_auth" hint cookie is present. */
export const GET = handle(async () => {
  const jar = await cookies();
  const hasSession = !!jar.get(SESSION_COOKIE)?.value;
  const user = hasSession ? await currentUser({ checkRevoked: true }) : null;
  if (!user) {
    const res = ok({ user: null, profile: null });
    // only tidy up when there was something stale to remove
    if (hasSession || jar.get(HINT_COOKIE)) clearSessionCookies(res);
    return res;
  }
  const doc = await ensureUserDoc(user.uid, { name: user.name, email: user.email });
  return ok({
    user: { uid: user.uid, email: user.email, name: doc.name || user.name, emailVerified: user.emailVerified, role: user.role },
    profile: toProfile(user.uid, doc),
  });
});
