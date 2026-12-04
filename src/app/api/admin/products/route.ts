import { adminProducts, revalidateCatalog } from "@/server/catalog";
import { adminHandle } from "@/server/admin-route";
import { ok, readBody } from "@/server/http";
import { createProduct, productInputSchema } from "@/server/product-admin";

/** Every product, hidden ones included (admin). `imported` is false until the starter products have been imported. */
export const GET = adminHandle(async () => {
  const products = await adminProducts();
  return ok({ products, imported: products.length > 0 });
});

/** Add a product. */
export const POST = adminHandle(async (req) => {
  const input = await readBody(req, productInputSchema);
  const product = await createProduct(input);
  revalidateCatalog();
  return ok({ product }, { status: 201 });
});
