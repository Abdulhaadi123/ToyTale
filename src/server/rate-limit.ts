import "server-only";
import { createHash } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { db } from "./firebase/admin";
import { ApiError, clientIp } from "./http";

/**
 * A small, shared "too many tries" guard (login, sign-up, password reset, order placement, contact, newsletter...).
 * The counters live in Firestore, so they hold across Vercel's many short-lived server instances.
 * Optional: turn on a TTL policy for `rateLimits.expiresAt` in Firestore to have old counters deleted for you.
 * If the counter store itself is unavailable the guard lets the request through rather than blocking customers.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<{ allowed: boolean; retryAfter: number }> {
  const id = createHash("sha256").update(key).digest("hex").slice(0, 40);
  const ref = db().collection("rateLimits").doc(id);
  try {
    return await db().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const now = Date.now();
      const data = snap.data() as { count: number; resetAt: number } | undefined;
      if (!data || data.resetAt <= now) {
        tx.set(ref, { count: 1, resetAt: now + windowSeconds * 1000, expiresAt: Timestamp.fromMillis(now + windowSeconds * 1000 + 3_600_000) });
        return { allowed: true, retryAfter: 0 };
      }
      if (data.count >= limit) return { allowed: false, retryAfter: Math.max(1, Math.ceil((data.resetAt - now) / 1000)) };
      tx.update(ref, { count: data.count + 1 });
      return { allowed: true, retryAfter: 0 };
    });
  } catch (e) {
    console.error("[rate-limit] counter store failed; letting the request through:", e);
    return { allowed: true, retryAfter: 0 };
  }
}

/** Throws a friendly 429 when `who` has done `action` more than `limit` times in the window. */
export async function enforceLimit(req: Request, action: string, limit: number, windowSeconds: number, message: string, extraKey = ""): Promise<void> {
  const result = await rateLimit(`${action}:${clientIp(req)}:${extraKey}`, limit, windowSeconds);
  if (!result.allowed) throw new ApiError(429, "rate-limited", message, undefined, result.retryAfter);
}
