import "server-only";
import { randomUUID } from "node:crypto";
import { CloudinaryError, getCloudinaryConfig, uploadImage } from "./cloudinary";
import { storageBucket } from "./firebase/admin";
import { getFirebaseConfig } from "./firebase/config";
import { ApiError } from "./http";

/**
 * Product photos. They go to Cloudinary when CLOUDINARY_URL is set (free, the normal choice), otherwise to this project's
 * Firebase Storage bucket (needs the paid Blaze plan). Only a signed-in admin can add one (the route checks), and nothing
 * else ever writes here.
 */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024; // Vercel's request limit is 4.5 MB, so stay under it

const TYPES: Record<string, { ext: string; matches: (b: Buffer) => boolean }> = {
  "image/jpeg": { ext: "jpg", matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  "image/webp": { ext: "webp", matches: (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP" },
};

/** The file really is the kind of picture it says it is (the first bytes must match), not just named like one. */
export function checkPhoto(bytes: Buffer, contentType: string): string {
  const type = TYPES[contentType];
  if (!type) throw new ApiError(415, "unsupported", "Please upload a JPEG, PNG or WebP picture.");
  if (bytes.length === 0) throw new ApiError(422, "invalid", "That file is empty.");
  if (bytes.length > MAX_PHOTO_BYTES) throw new ApiError(413, "too-large", "That picture is too big. Please use one under 4 MB.");
  if (!type.matches(bytes)) throw new ApiError(415, "unsupported", "That file doesn't look like a real picture.");
  return type.ext;
}

/** Stores the picture and returns the public address the shop pages show it from. */
export async function saveProductPhoto(bytes: Buffer, contentType: string): Promise<string> {
  const ext = checkPhoto(bytes, contentType);
  if (getCloudinaryConfig()) {
    try {
      return (await uploadImage(bytes, contentType, ext)).url;
    } catch (e) {
      console.error("[photos] the upload to Cloudinary failed:", e instanceof Error ? e.message : e);
      // this route is for the signed-in admin only, so a hint about the setting is useful and safe
      if (e instanceof CloudinaryError && (e.status === 401 || e.status === 403)) {
        throw new ApiError(502, "storage-failed", "Cloudinary refused the upload. Check the CLOUDINARY_URL setting (API key, secret and cloud name).");
      }
      throw new ApiError(502, "storage-failed", "The picture could not be saved right now. Please try again in a moment.");
    }
  }
  const bucket = await storageBucket();
  const path = `products/${Date.now().toString(36)}-${randomUUID().slice(0, 8)}.${ext}`;
  const token = randomUUID();
  await bucket.file(path).save(bytes, {
    contentType,
    resumable: false,
    metadata: { cacheControl: "public, max-age=31536000, immutable", metadata: { firebaseStorageDownloadTokens: token } },
  });
  const emulator = getFirebaseConfig()?.emulator.storage;
  const origin = emulator ? `http://${emulator}` : "https://firebasestorage.googleapis.com";
  return `${origin}/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}
