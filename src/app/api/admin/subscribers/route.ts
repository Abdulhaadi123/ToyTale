import { adminHandle } from "@/server/admin-route";
import { listSubscribers, subscribersCsv } from "@/server/community";
import { ok } from "@/server/http";

/** The mailing list. Add ?format=csv to download it as a spreadsheet file. */
export const GET = adminHandle(async (req) => {
  const list = await listSubscribers();
  if (new URL(req.url).searchParams.get("format") === "csv") {
    return new Response(subscribersCsv(list), {
      headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="toytale-newsletter.csv"', "cache-control": "no-store" },
    });
  }
  return ok({ subscribers: list });
});
