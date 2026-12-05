import { adminHandle } from "@/server/admin-route";
import { ok } from "@/server/http";
import { clearSearches, searchReport, searchesCsv } from "@/server/searches";

const RANGES = [7, 30, 0];

/** What visitors search for. ?days=7, 30 or 0 (all time); add &format=csv to download it as a spreadsheet file. */
export const GET = adminHandle(async (req) => {
  const params = new URL(req.url).searchParams;
  const asked = Number(params.get("days") ?? 30);
  const report = await searchReport(RANGES.includes(asked) ? asked : 30);
  if (params.get("format") === "csv") {
    return new Response(searchesCsv(report), {
      headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="toytale-searches.csv"', "cache-control": "no-store" },
    });
  }
  return ok(report);
});

/** Empties the whole list. */
export const DELETE = adminHandle(async () => ok({ removed: await clearSearches() }));
