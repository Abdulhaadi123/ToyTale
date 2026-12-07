import "server-only";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { SessionInfo } from "@/lib/account/types";
import { adminAuth } from "./firebase/admin";
import { adminEmails, BackendNotConfiguredError } from "./firebase/config";
import { ApiError } from "./http";

/**
 * Who is signed in. After a successful sign-in the server swaps Firebase's short-lived ID token for a long-lived
 * *session cookie* that JavaScript cannot read (HttpOnly). A second, harmless cookie (`tt_auth=1`) only tells the
 * browser "someone may be signed in here", so anonymous visitors never trigger a "who am I?" request.
 */
export const SESSION_COOKIE = "tt_session";
export const HINT_COOKIE = "tt_auth";

const sessionDays = Math.min(14, Math.max(1, Number(process.env.SESSION_DAYS) || 14)); // Firebase allows at most 14

export type Role = SessionInfo["role"];

export function roleFor(email: string | undefined, emailVerified: boolean, claims?: Record<string, unknown>): Role {
  if (claims?.admin === true) return "admin";
  // the address must be verified, otherwise anyone could sign up with the owner's email and walk into /admin
  if (email && emailVerified && adminEmails().includes(email.toLowerCase())) return "admin";
  return "customer";
}

export interface MintedSession {
  value: string;
  maxAge: number;
}

/** Turns a fresh ID token (from a password check) into a session cookie value. */
export async function mintSession(idToken: string): Promise<MintedSession> {
  const maxAge = sessionDays * 24 * 60 * 60;
  const value = await (await adminAuth()).createSessionCookie(idToken, { expiresIn: maxAge * 1000 });
  return { value, maxAge };
}

export function setSessionCookies(res: NextResponse, session: MintedSession): void {
  const secure = process.env.NODE_ENV === "production";
  res.cookies.set(SESSION_COOKIE, session.value, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: session.maxAge });
  res.cookies.set(HINT_COOKIE, "1", { httpOnly: false, secure, sameSite: "lax", path: "/", maxAge: session.maxAge });
}

export function clearSessionCookies(res: NextResponse): void {
  const secure = process.env.NODE_ENV === "production";
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 0 });
  res.cookies.set(HINT_COOKIE, "", { httpOnly: false, secure, sameSite: "lax", path: "/", maxAge: 0 });
}

/**
 * The signed-in person, or null. `checkRevoked` asks Firebase whether the session was cancelled (password
 * changed, signed out everywhere): use it for anything that changes data or shows the admin.
 */
export async function currentUser(opts: { checkRevoked?: boolean } = {}): Promise<(SessionInfo & { claims: Record<string, unknown> }) | null> {
  const jar = await cookies();
  const value = jar.get(SESSION_COOKIE)?.value;
  if (!value) return null;
  try {
    const token = await (await adminAuth()).verifySessionCookie(value, opts.checkRevoked ?? false);
    const email = token.email ?? "";
    const verified = !!token.email_verified;
    return {
      uid: token.uid,
      email,
      name: typeof token.name === "string" ? token.name : "",
      emailVerified: verified,
      role: roleFor(email, verified, token),
      claims: token,
    };
  } catch (e) {
    // an expired, cancelled or forged cookie is a normal "not signed in"; anything else (the SDK could not load, no network) must show up in the logs
    const code = (e as { code?: unknown } | null)?.code;
    if (!(typeof code === "string" && code.startsWith("auth/")) && !(e instanceof BackendNotConfiguredError)) console.error("[auth] could not check the session cookie:", e);
    return null;
  }
}

export async function requireUser(): Promise<SessionInfo & { claims: Record<string, unknown> }> {
  const user = await currentUser({ checkRevoked: true });
  if (!user) throw new ApiError(401, "signed-out", "Please log in to continue.");
  return user;
}

export async function requireAdmin(): Promise<SessionInfo & { claims: Record<string, unknown> }> {
  const user = await currentUser({ checkRevoked: true });
  if (!user) throw new ApiError(401, "signed-out", "Please log in to continue.");
  if (user.role !== "admin") throw new ApiError(403, "forbidden", "You don't have access to this.");
  return user;
}
