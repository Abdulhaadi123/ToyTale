import { getCloudinaryConfig } from "@/server/cloudinary";
import { adminAuth, db } from "@/server/firebase/admin";
import { credentialMode, getFirebaseConfig } from "@/server/firebase/config";
import { handle, ok } from "@/server/http";

/**
 * "Is the shop connected?" for you (and for an uptime monitor). It says how the server signs in to Google, whether it can
 * read the database and Firebase Authentication, and whether photo upload is set up. No secrets and no customer data.
 * The two checks are repeated at most every 30 seconds, so calling this often costs nothing.
 */
let last: { at: number; database: string; auth: string } | undefined;

function reason(e: unknown): string {
  const code = (e as { code?: unknown } | null)?.code;
  return `error (${typeof code === "string" || typeof code === "number" ? code : e instanceof Error ? e.name : "unknown"})`;
}

async function check(): Promise<{ database: string; auth: string }> {
  if (last && Date.now() - last.at < 30_000) return last;
  let database = "ok";
  let auth = "ok";
  try {
    await db().collection("meta").doc("import").get();
  } catch (e) {
    console.error("[health] the database could not be read:", e);
    database = reason(e);
  }
  try {
    await (await adminAuth()).listUsers(1);
  } catch (e) {
    console.error("[health] Firebase Authentication could not be reached:", e);
    auth = reason(e);
  }
  last = { at: Date.now(), database, auth };
  return last;
}

export const GET = handle(
  async () => {
    const cfg = getFirebaseConfig();
    const photos = getCloudinaryConfig() ? "cloudinary" : cfg?.storageBucket || cfg?.emulator.storage ? "firebase-storage" : "off";
    if (!cfg) return ok({ status: "demo", backend: "off", photos });
    const { database, auth } = await check();
    const healthy = database === "ok" && auth === "ok";
    return ok({ status: healthy ? "ok" : "degraded", backend: "firebase", credentials: credentialMode(), database, auth, photos }, { status: healthy ? 200 : 503 });
  },
  { allowWhenOff: true }
);
