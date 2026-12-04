import { adminHandle } from "@/server/admin-route";
import { revalidateCatalog } from "@/server/catalog";
import { ok, readBody } from "@/server/http";
import { getSettings, saveSettings, settingsPatchSchema } from "@/server/settings";
import type { StoreSettings } from "@/data/settings";

export const GET = adminHandle(async () => ok({ settings: await getSettings() }));

/** Change any of the shop's settings (contact, bank, delivery, which categories are switched off). */
export const PUT = adminHandle(async (req) => {
  const change = (await readBody(req, settingsPatchSchema)) as Partial<StoreSettings>;
  const settings = await saveSettings(change);
  revalidateCatalog(); // pages that list categories and prices are rebuilt too
  return ok({ settings });
});
