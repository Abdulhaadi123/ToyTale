import { adminHandle } from "@/server/admin-route";
import { contentForAdmin } from "@/server/content";
import { ok } from "@/server/http";

/** The wording of the editable pages, what it was before the owner changed it, and what has been changed. */
export const GET = adminHandle(async () => ok(await contentForAdmin()));
