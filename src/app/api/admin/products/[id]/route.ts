import { revalidateCatalog } from "@/server/catalog";
import { adminHandle } from "@/server/admin-route";
import { ok, readBody } from "@/server/http";
import { deleteProduct, productInputSchema, productQuickSchema, quickUpdateProduct, updateProduct } from "@/server/product-admin";

const idOf = async (ctx: { params: Promise<Record<string, string | string[]>> }) => String((await ctx.params).id);

/** Save the whole product form. */
export const PUT = adminHandle(async (req, ctx) => {
  const input = await readBody(req, productInputSchema);
  const product = await updateProduct(await idOf(ctx), input);
  revalidateCatalog();
  return ok({ product });
});

/** Quick changes from the tables: stock, visible/hidden, price. */
export const PATCH = adminHandle(async (req, ctx) => {
  const change = await readBody(req, productQuickSchema);
  const product = await quickUpdateProduct(await idOf(ctx), change);
  revalidateCatalog();
  return ok({ product });
});

export const DELETE = adminHandle(async (_req, ctx) => {
  await deleteProduct(await idOf(ctx));
  revalidateCatalog();
  return ok({ ok: true });
});
