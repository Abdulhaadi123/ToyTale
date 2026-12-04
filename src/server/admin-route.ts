import "server-only";
import type { NextRequest } from "next/server";
import type { SessionInfo } from "@/lib/account/types";
import { handle } from "./http";
import { requireAdmin } from "./session";

type Ctx = { params: Promise<Record<string, string | string[]>> };

/** A route only a signed-in admin may call (checked against Firebase on every request). */
export function adminHandle(fn: (req: NextRequest, ctx: Ctx, admin: SessionInfo) => Promise<Response>) {
  return handle(async (req, ctx) => fn(req, ctx, await requireAdmin()));
}
