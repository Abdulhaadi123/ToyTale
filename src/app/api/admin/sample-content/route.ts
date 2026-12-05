import { adminHandle } from "@/server/admin-route";
import { ok } from "@/server/http";
import { removeSampleContent } from "@/server/reviews";

/** Take away the starter shop's made-up star ratings, sample reviews and testimonials. Real reviews are kept. */
export const POST = adminHandle(async () => ok({ removed: await removeSampleContent() }));
