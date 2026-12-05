import { adminHandle } from "@/server/admin-route";
import { categoryOrderSchema, reorderCategories } from "@/server/categories";
import { ok, readBody } from "@/server/http";

/** The order the categories are shown in (menus, filters, the home page). */
export const PUT = adminHandle(async (req) => {
  const { ids } = await readBody(req, categoryOrderSchema);
  await reorderCategories(ids);
  return ok({ ok: true });
});
