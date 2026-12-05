import { adminHandle } from "@/server/admin-route";
import { ok } from "@/server/http";
import { adminListReviews } from "@/server/reviews";

export const GET = adminHandle(async () => ok({ reviews: await adminListReviews() }));
