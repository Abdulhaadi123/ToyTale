import { adminHandle } from "@/server/admin-route";
import { listMessages } from "@/server/community";
import { ok } from "@/server/http";

/** Messages sent from the contact form, newest first. */
export const GET = adminHandle(async () => ok({ messages: await listMessages() }));
