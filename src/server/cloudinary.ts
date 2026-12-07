import "server-only";
import { createHash, randomUUID } from "node:crypto";

/**
 * Product photos are kept on Cloudinary: a free plan, no card, and it serves the pictures from its own fast CDN.
 * (Firebase Storage would need the paid Blaze plan.) Only a signed-in admin can add a picture; the route checks that,
 * then this file sends the picture to Cloudinary with a signed request. The secret never reaches the browser.
 *
 *   CLOUDINARY_URL   cloudinary://API_KEY:API_SECRET@CLOUD_NAME   (Cloudinary dashboard -> Settings -> API Keys, "copy")
 *     -- or --
 *   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
 *
 * Nothing in this file imports Next.js or Firebase, so its tests run with plain Node (npm run test:unit).
 */

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

/**
 * Reads `cloudinary://API_KEY:API_SECRET@CLOUD_NAME`. A pasted `CLOUDINARY_URL=` in front, quotes and spaces are forgiven,
 * because that is how it looks when copied from the dashboard or a .env file.
 */
export function parseCloudinaryUrl(raw: string): CloudinaryConfig | null {
  const text = raw
    .trim()
    .replace(/^CLOUDINARY_URL\s*=\s*/i, "")
    .replace(/^["']+|["']+$/g, "")
    .trim();
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== "cloudinary:") return null;
  const apiKey = decodeURIComponent(url.username);
  const apiSecret = decodeURIComponent(url.password);
  const cloudName = decodeURIComponent(url.hostname);
  if (!apiKey || !apiSecret || !cloudName) return null;
  return { cloudName, apiKey, apiSecret };
}

let cached: CloudinaryConfig | null | undefined;

/** The Cloudinary settings, or null when photo upload to Cloudinary is not set up. */
export function getCloudinaryConfig(): CloudinaryConfig | null {
  if (cached !== undefined) return cached;
  const url = process.env.CLOUDINARY_URL?.trim();
  if (url) {
    cached = parseCloudinaryUrl(url);
    if (!cached) {
      // never print the value: it contains the secret
      console.error('[photos] CLOUDINARY_URL is set but is not in the form cloudinary://API_KEY:API_SECRET@CLOUD_NAME. In the Cloudinary dashboard (Settings -> API Keys) use the copy button next to the "API environment variable"; a value showing **** is not the real secret.');
    } else if (/^\*+$/.test(cached.apiSecret)) {
      console.error("[photos] CLOUDINARY_URL contains a hidden secret (****). Copy it with the copy button in the Cloudinary dashboard, not from the screen.");
      cached = null;
    }
    return cached;
  }
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  cached = cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
  return cached;
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfig() !== null;
}

/** Forget the cached settings (tests only). */
export function resetCloudinaryForTests(): void {
  cached = undefined;
}

export class CloudinaryError extends Error {
  status: number | undefined;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "CloudinaryError";
    this.status = status;
  }
}

/**
 * Cloudinary's signature: every field of the request except the file, cloud name, resource type and API key, written as
 * `name=value`, sorted by name and joined with `&`, then the API secret added at the end and the whole thing hashed.
 */
export function signUpload(params: Record<string, string | number | undefined>, apiSecret: string, algorithm: "sha1" | "sha256" = "sha1"): string {
  const toSign = Object.entries(params)
    .filter(([name, value]) => value !== undefined && value !== "" && !["file", "cloud_name", "resource_type", "api_key"].includes(name))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, value]) => `${name}=${value}`)
    .join("&");
  return createHash(algorithm).update(toSign + apiSecret).digest("hex");
}

/** Where Cloudinary's upload service is. Only tests change it (to a fake Cloudinary on this machine). */
function apiBase(): string {
  return (process.env.CLOUDINARY_API_BASE?.trim() || "https://api.cloudinary.com").replace(/\/+$/, "");
}

const FORMATS = "jpg,jpeg,png,webp";

export interface UploadedImage {
  /** the https address the shop shows the picture from */
  url: string;
  /** Cloudinary's name for it (folder/name, no extension) */
  publicId: string;
}

/** Sends one picture to Cloudinary and returns where it can be seen. The caller has already checked it is a real picture. */
export async function uploadImage(bytes: Buffer, contentType: string, extension: string): Promise<UploadedImage> {
  const cfg = getCloudinaryConfig();
  if (!cfg) throw new CloudinaryError("Cloudinary is not configured.");
  const publicId = `${process.env.CLOUDINARY_FOLDER?.trim() || "toytale/products"}/${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`;
  const endpoint = `${apiBase()}/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`;

  let lastMessage = "Cloudinary did not accept the picture.";
  let lastStatus: number | undefined;
  // Cloudinary accounts sign with SHA-1 unless the owner switched them to SHA-256; the second try covers that.
  for (const algorithm of ["sha1", "sha256"] as const) {
    const timestamp = Math.floor(Date.now() / 1000);
    const signed = { allowed_formats: FORMATS, public_id: publicId, timestamp };
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(bytes)], { type: contentType }), `photo.${extension}`);
    form.set("api_key", cfg.apiKey);
    form.set("allowed_formats", FORMATS);
    form.set("public_id", publicId);
    form.set("timestamp", String(timestamp));
    form.set("signature", signUpload(signed, cfg.apiSecret, algorithm));

    let res: Response;
    try {
      res = await fetch(endpoint, { method: "POST", body: form, signal: AbortSignal.timeout(25_000) });
    } catch (e) {
      throw new CloudinaryError(`Could not reach Cloudinary: ${e instanceof Error ? e.message : String(e)}`);
    }
    const text = await res.text();
    let json: { secure_url?: unknown; public_id?: unknown; error?: { message?: unknown } } | null = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      /* not JSON */
    }
    if (res.ok && typeof json?.secure_url === "string" && json.secure_url.startsWith("https://")) {
      return { url: json.secure_url, publicId: typeof json.public_id === "string" ? json.public_id : publicId };
    }
    lastStatus = res.status;
    lastMessage = typeof json?.error?.message === "string" ? json.error.message : `Cloudinary answered HTTP ${res.status}.`;
    if (!/signature/i.test(lastMessage)) break;
  }
  throw new CloudinaryError(lastMessage, lastStatus);
}

/** True for a picture address that belongs to this shop's own Cloudinary account (and nobody else's). */
export function isCloudinaryImage(src: string): boolean {
  const cfg = getCloudinaryConfig();
  if (!cfg) return false;
  try {
    const u = new URL(src);
    return u.protocol === "https:" && u.hostname === "res.cloudinary.com" && u.pathname.startsWith(`/${cfg.cloudName}/image/upload/`) && !u.pathname.includes("..");
  } catch {
    return false;
  }
}
