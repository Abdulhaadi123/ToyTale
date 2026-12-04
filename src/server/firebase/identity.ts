import "server-only";
import { BackendNotConfiguredError, getFirebaseConfig } from "./config";

/**
 * Firebase Authentication over its REST API (Identity Toolkit). Checking an email and password, sending the
 * verification and password-reset emails, and applying their links all happen here on the server, so the
 * browser never needs the Firebase client library (a good 50 KB less JavaScript on every page).
 */

export type IdentityCode =
  | "invalid-credentials"
  | "email-exists"
  | "weak-password"
  | "invalid-email"
  | "user-disabled"
  | "too-many-attempts"
  | "invalid-code"
  | "expired-code"
  | "not-enabled"
  | "not-set-up"
  | "unknown";

export class IdentityError extends Error {
  constructor(
    public code: IdentityCode,
    public raw: string,
    public status: number
  ) {
    super(raw);
    this.name = "IdentityError";
  }
}

function classify(message: string): IdentityCode {
  const m = message.toUpperCase();
  if (m.startsWith("INVALID_LOGIN_CREDENTIALS") || m.startsWith("EMAIL_NOT_FOUND") || m.startsWith("INVALID_PASSWORD")) return "invalid-credentials";
  if (m.startsWith("EMAIL_EXISTS")) return "email-exists";
  if (m.startsWith("WEAK_PASSWORD")) return "weak-password";
  if (m.startsWith("INVALID_EMAIL") || m.startsWith("MISSING_EMAIL")) return "invalid-email";
  if (m.startsWith("USER_DISABLED")) return "user-disabled";
  if (m.startsWith("TOO_MANY_ATTEMPTS")) return "too-many-attempts";
  if (m.startsWith("INVALID_OOB_CODE")) return "invalid-code";
  if (m.startsWith("EXPIRED_OOB_CODE")) return "expired-code";
  if (m.startsWith("OPERATION_NOT_ALLOWED") || m.startsWith("PASSWORD_LOGIN_DISABLED")) return "not-enabled";
  if (m.startsWith("CONFIGURATION_NOT_FOUND") || m.startsWith("API_KEY") || m.startsWith("INVALID_API_KEY")) return "not-set-up";
  return "unknown";
}

async function call<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const cfg = getFirebaseConfig();
  if (!cfg) throw new BackendNotConfiguredError();
  const base = cfg.emulator.auth ? `http://${cfg.emulator.auth}/identitytoolkit.googleapis.com/v1` : "https://identitytoolkit.googleapis.com/v1";
  const res = await fetch(`${base}/${path}?key=${encodeURIComponent(cfg.apiKey)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } } & T;
  if (!res.ok) {
    const raw = json.error?.message ?? `HTTP ${res.status}`;
    throw new IdentityError(classify(raw), raw, res.status);
  }
  return json;
}

export interface SignInResult {
  idToken: string;
  refreshToken: string;
  localId: string;
  email: string;
  expiresIn: string;
}

/** Checks an email and password. The result's idToken is what a session cookie is minted from. */
export function signInWithPassword(email: string, password: string): Promise<SignInResult> {
  return call<SignInResult>("accounts:signInWithPassword", { email, password, returnSecureToken: true });
}

/** Exchanges a server-made custom token for an ID token (used to act for a signed-in person without their password). */
export function signInWithCustomToken(token: string): Promise<SignInResult> {
  return call<SignInResult>("accounts:signInWithCustomToken", { token, returnSecureToken: true });
}

/** Firebase emails a reset link (its own hosted page, or the page set under Authentication -> Templates). */
export function sendPasswordResetEmail(email: string, continueUrl?: string): Promise<{ email: string }> {
  return call("accounts:sendOobCode", { requestType: "PASSWORD_RESET", email, ...(continueUrl ? { continueUrl } : {}) });
}

/** Firebase emails a link that proves the address belongs to the person who signed up. */
export function sendVerificationEmail(idToken: string, continueUrl?: string): Promise<{ email: string }> {
  return call("accounts:sendOobCode", { requestType: "VERIFY_EMAIL", idToken, ...(continueUrl ? { continueUrl } : {}) });
}

/** Applies the link from a verification email (used by the /verify-email page). */
export function applyVerificationCode(oobCode: string): Promise<{ email: string }> {
  return call("accounts:update", { oobCode });
}

/** Checks a password-reset link and returns the email it belongs to. */
export function checkResetCode(oobCode: string): Promise<{ email: string }> {
  return call("accounts:resetPassword", { oobCode });
}

/** Sets the new password from a reset link. */
export function confirmPasswordReset(oobCode: string, newPassword: string): Promise<{ email: string }> {
  return call("accounts:resetPassword", { oobCode, newPassword });
}
