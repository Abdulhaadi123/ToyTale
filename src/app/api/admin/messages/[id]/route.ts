import * as z from "zod";
import { adminHandle } from "@/server/admin-route";
import { deleteMessage, setMessageStatus } from "@/server/community";
import { ok, readBody } from "@/server/http";

const idOf = async (ctx: { params: Promise<Record<string, string | string[]>> }) => String((await ctx.params).id);

export const PATCH = adminHandle(async (req, ctx) => {
  const { status } = await readBody(req, z.object({ status: z.enum(["new", "done"]) }));
  return ok({ message: await setMessageStatus(await idOf(ctx), status) });
});

export const DELETE = adminHandle(async (_req, ctx) => {
  await deleteMessage(await idOf(ctx));
  return ok({ ok: true });
});
