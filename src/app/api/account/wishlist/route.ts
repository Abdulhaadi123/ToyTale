import * as z from "zod";
import { handle, ok, readBody } from "@/server/http";
import { requireUser } from "@/server/session";
import { getWishlist, setWishlist } from "@/server/users";

const schema = z.object({ ids: z.array(z.string().trim().min(1).max(80)).max(200, "A wishlist can hold up to 200 toys.") });

/** The signed-in customer's wishlist, saved with their account. */
export const GET = handle(async () => {
  const user = await requireUser();
  return ok({ ids: await getWishlist(user.uid) });
});

export const PUT = handle(async (req) => {
  const user = await requireUser();
  const { ids } = await readBody(req, schema);
  return ok({ ids: await setWishlist(user.uid, ids) });
});
