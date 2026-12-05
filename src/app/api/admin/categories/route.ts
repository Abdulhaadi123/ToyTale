import { adminHandle } from "@/server/admin-route";
import { categoriesForAdmin, categoryInputSchema, createCategory } from "@/server/categories";
import { ok, readBody } from "@/server/http";

/** Every category (shipped and the owner's own) with how many toys are in each, and which are hidden. */
export const GET = adminHandle(async () => ok(await categoriesForAdmin()));

/** A new category. Its web address is made from its name. */
export const POST = adminHandle(async (req) => {
  const input = await readBody(req, categoryInputSchema);
  return ok({ category: await createCategory(input) }, { status: 201 });
});
