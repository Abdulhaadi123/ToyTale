import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { ZodType } from "zod";
import { BackendNotConfiguredError, isBackendConfigured } from "./firebase/config";
import { FederationError } from "./firebase/federation";
import { IdentityError } from "./firebase/identity";

/** An error that is safe to show to the person who made the request. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
    public retryAfter?: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const NO_STORE = { "Cache-Control": "no-store" };

export function ok<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, { ...init, headers: { ...NO_STORE, ...(init?.headers ?? {}) } });
}

function fail(status: number, code: string, message: string, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}): NextResponse {
  return NextResponse.json({ error: { code, message, ...extra } }, { status, headers: { ...NO_STORE, ...headers } });
}

/** Reads and validates a JSON body. Field problems come back as `fields` so a form can show them. */
export async function readBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError(400, "bad-request", "That request could not be read. Please try again.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.length ? issue.path.join(".") : "form";
      if (!fields[key]) fields[key] = issue.message;
    }
    throw new ApiError(422, "invalid", "Please check the highlighted fields.", fields);
  }
  return parsed.data;
}

/**
 * Unsafe requests (anything but GET/HEAD) must come from this site. Browsers always send either
 * Sec-Fetch-Site or Origin, so a form on another website cannot make a visitor's browser change anything here.
 */
export function assertSameOrigin(req: Request): void {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") throw new ApiError(403, "cross-site", "That request was blocked.");
  const origin = req.headers.get("origin");
  if (origin) {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      /* treated as a mismatch below */
    }
    if (!host || originHost !== host) throw new ApiError(403, "cross-site", "That request was blocked.");
  }
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

type Ctx = { params: Promise<Record<string, string | string[]>> };

/**
 * Wraps a route handler: backend switched on, same-origin for writes, and every failure turned into a tidy JSON
 * error. Unexpected errors are logged in full (Vercel -> Logs) but only a friendly line reaches the browser.
 */
export function handle(fn: (req: NextRequest, ctx: Ctx) => Promise<Response>, opts: { allowWhenOff?: boolean } = {}) {
  return async (req: NextRequest, ctx: Ctx): Promise<Response> => {
    try {
      if (!opts.allowWhenOff && !isBackendConfigured()) throw new BackendNotConfiguredError();
      assertSameOrigin(req);
      return await fn(req, ctx);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function errorResponse(e: unknown): NextResponse {
  if (e instanceof ApiError) {
    return fail(e.status, e.code, e.message, e.fields ? { fields: e.fields } : {}, e.retryAfter ? { "Retry-After": String(e.retryAfter) } : {});
  }
  if (e instanceof BackendNotConfiguredError) {
    return fail(501, "backend-off", "The online store backend is not switched on yet.");
  }
  if (e instanceof IdentityError) {
    switch (e.code) {
      case "invalid-credentials":
        return fail(401, "invalid-credentials", "That email and password don't match. Please try again.");
      case "user-disabled":
        return fail(403, "disabled", "This account has been disabled. Please contact us.");
      case "too-many-attempts":
        return fail(429, "rate-limited", "Too many attempts. Please wait a few minutes and try again.");
      case "email-exists":
        return fail(409, "email-exists", "An account with this email already exists. Try logging in.", { fields: { email: "This email is already registered." } });
      case "weak-password":
        return fail(422, "invalid", "Please choose a stronger password.", { fields: { password: "Use at least 8 characters." } });
      case "invalid-email":
        return fail(422, "invalid", "Please enter a valid email address.", { fields: { email: "Please enter a valid email address." } });
      case "invalid-code":
      case "expired-code":
        return fail(400, "invalid-code", "That link is no longer valid. Please request a new one.");
      case "not-enabled":
        console.error("[auth] Email/password sign-in is not enabled. Firebase console -> Authentication -> Sign-in method -> Email/Password.");
        break;
      case "not-set-up":
        console.error("[auth] Firebase Authentication is not set up for this project (or the API key is wrong). Console -> Authentication -> Get started; check FIREBASE_API_KEY.");
        break;
      default:
        console.error("[auth] unexpected identity error:", e.raw);
    }
    return fail(503, "auth-unavailable", "Sign-in is not available right now. Please try again in a moment.");
  }
  if (e instanceof FederationError) {
    console.error("[firebase] keyless sign-in problem:", e.message);
    return fail(503, "database-unavailable", "The shop can't reach its database right now. Please try again in a moment.");
  }
  // Firebase said "not found", "no permission" or "not signed in": almost always a setup slip (the database was never created,
  // or the key belongs to another project), so say that instead of a vague error
  const code = (e as { code?: unknown } | null)?.code;
  if (code === 5 || code === 7 || code === 16 || (typeof code === "string" && /^auth\/(project-not-found|insufficient-permission|invalid-credential|internal-error)$/.test(code))) {
    console.error("[firebase] the project could not be reached. Check that Firestore was created in the same project as the service-account key (docs/FIREBASE_SETUP.md, steps A2 and B1):", e);
    return fail(503, "database-unavailable", "The shop can't reach its database yet. Check that Firestore was created in the same Firebase project as the key you added (steps A2 and B1 of the setup guide).");
  }
  console.error("[api] unexpected error:", e);
  return fail(500, "server-error", "Something went wrong on our side. Please try again.");
}
