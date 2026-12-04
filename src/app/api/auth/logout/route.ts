import { handle, ok } from "@/server/http";
import { clearSessionCookies } from "@/server/session";

/** Forget this browser's session. */
export const POST = handle(async () => {
  const res = ok({ ok: true });
  clearSessionCookies(res);
  return res;
}, { allowWhenOff: true });
