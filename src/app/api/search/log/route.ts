import { handle, ok, readBody } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";
import { logSearch, searchLogSchema } from "@/server/searches";

/** A visitor searched for something: count it. Only the words are kept, nothing about the visitor. */
export const POST = handle(async (req) => {
  await enforceLimit(req, "search-log", 60, 600, "Too many searches from here. Please try again in a while.");
  const { q, results } = await readBody(req, searchLogSchema);
  return ok({ ok: true, saved: await logSearch(q, results) });
});
