import { adminHandle } from "@/server/admin-route";
import { ApiError, ok } from "@/server/http";
import { isStorageConfigured } from "@/server/firebase/config";
import { enforceLimit } from "@/server/rate-limit";
import { saveProductPhoto } from "@/server/storage";

/** Upload one product picture (multipart form, field "file"). Needs Firebase Storage to be set up. */
export const POST = adminHandle(async (req, _ctx, admin) => {
  if (!isStorageConfigured()) {
    throw new ApiError(503, "storage-off", "Photo upload isn't set up yet. Add FIREBASE_STORAGE_BUCKET (see the Firebase setup guide), or use the pictures already on the site.");
  }
  await enforceLimit(req, "upload", 120, 3600, "That's a lot of uploads. Please try again in a little while.", admin.uid);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new ApiError(422, "invalid", "Choose a picture to upload.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const url = await saveProductPhoto(bytes, file.type);
  return ok({ url }, { status: 201 });
});
