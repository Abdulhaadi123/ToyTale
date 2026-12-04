import { handle, ok, readBody } from "@/server/http";
import { requireUser } from "@/server/session";
import { ensureUserDoc, toProfile, updateUserDoc } from "@/server/users";
import type { SavedAddress } from "@/lib/account/types";
import { addressesSchema } from "@/lib/account/schemas";

/** Replace the saved address list (the browser sends the whole list; the server checks it and keeps exactly one default). */
export const PUT = handle(async (req) => {
  const user = await requireUser();
  const list = (await readBody(req, addressesSchema)) as SavedAddress[];
  const firstDefault = list.findIndex((a) => a.isDefault);
  const addresses = list.map((a, i) => ({ ...a, isDefault: list.length > 0 && i === (firstDefault === -1 ? 0 : firstDefault) }));
  await ensureUserDoc(user.uid, { name: user.name, email: user.email });
  await updateUserDoc(user.uid, { addresses });
  const doc = await ensureUserDoc(user.uid, { name: user.name, email: user.email });
  return ok({ profile: toProfile(user.uid, doc) });
});
