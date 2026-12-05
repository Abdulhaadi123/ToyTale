import { adminProducts, revalidateCatalog } from "@/server/catalog";
import { adminHandle } from "@/server/admin-route";
import { isStorageConfigured } from "@/server/firebase/config";
import { ok, readBody } from "@/server/http";
import { createProduct, productInputSchema } from "@/server/product-admin";

/** Every product, hidden ones included (admin). `imported` is false until the starter products have been imported; `storage` says whether photo upload is set up. */
export const GET = adminHandle(async () => {
  const products = await adminProducts();
  return ok({ products, imported: products.length > 0, storage: isStorageConfigured() });
});

/** Add a product. */
export const POST = adminHandle(async (req) => {
  const input = await readBody(req, productInputSchema);
  const product = await createProduct(input);
  revalidateCatalog();
  return ok({ product }, { status: 201 });
});
