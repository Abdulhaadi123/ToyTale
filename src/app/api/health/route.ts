import { getCloudinaryConfig } from "@/server/cloudinary";
import { adminAuth, db } from "@/server/firebase/admin";
import { credentialMode, getFirebaseConfig } from "@/server/firebase/config";
import { handle, ok } from "@/server/http";
import { mailMode } from "@/server/mail";

/**
 * "Is the shop connected?" for you (and for an uptime monitor). It says how the server signs in to Google, whether it can
 * read the database and Firebase Authentication, and whether photo upload and customer email are set up. No secrets and no customer data.
 * The two checks are repeated at most every 30 seconds, so calling this often costs nothing. Add ?timing=1 to also see how
 * many milliseconds each step took (repeated at most every 5 seconds), which tells a slow database from a slow sign-in.
 */
interface Result {
  at: number;
  database: string;
  auth: string;
  ms?: Record<string, number>;
}
let last: Result | undefined;
let lastTimed: Result | undefined;

function reason(e: unknown): string {
  const code = (e as { code?: unknown } | null)?.code;
  return `error (${typeof code === "string" || typeof code === "number" ? code : e instanceof Error ? e.name : "unknown"})`;
}

async function timed<T>(ms: Record<string, number>, name: string, fn: () => Promise<T>): Promise<T> {
  const start = performance.now();
  try {
    return await fn();
  } finally {
    ms[name] = Math.round(performance.now() - start);
  }
}

async function check(withTiming: boolean): Promise<Result> {
  const memo = withTiming ? lastTimed : last;
  if (memo && Date.now() - memo.at < (withTiming ? 5_000 : 30_000)) return memo;
  const ms: Record<string, number> = {};
  let database = "ok";
  let auth = "ok";
  try {
    const ref = db().collection("meta").doc("import");
    await timed(ms, "databaseFirstRead", () => ref.get());
    if (withTiming) await timed(ms, "databaseSecondRead", () => ref.get());
  } catch (e) {
    console.error("[health] the database could not be read:", e);
    database = reason(e);
  }
  try {
    const authApi = await timed(ms, "authLoad", () => adminAuth());
    await timed(ms, "authFirstCall", () => authApi.listUsers(1));
    if (withTiming) await timed(ms, "authSecondCall", () => authApi.listUsers(1));
  } catch (e) {
    console.error("[health] Firebase Authentication could not be reached:", e);
    auth = reason(e);
  }
  const result: Result = { at: Date.now(), database, auth, ...(withTiming ? { ms } : {}) };
  if (withTiming) lastTimed = result;
  else last = result;
  return result;
}

export const GET = handle(
  async (req) => {
    const cfg = getFirebaseConfig();
    const photos = getCloudinaryConfig() ? "cloudinary" : cfg?.storageBucket || cfg?.emulator.storage ? "firebase-storage" : "off";
    const email = mailMode();
    if (!cfg) return ok({ status: "demo", backend: "off", photos, email });
    const { database, auth, ms } = await check(req.nextUrl.searchParams.has("timing"));
    const healthy = database === "ok" && auth === "ok";
    return ok(
      { status: healthy ? "ok" : "degraded", backend: "firebase", credentials: credentialMode(), database, auth, photos, email, ...(ms ? { ms } : {}) },
      { status: healthy ? 200 : 503 }
    );
  },
  { allowWhenOff: true }
);
