import { contentTokens, type PolicyId } from "@/data/content";
import { policiesNeedReview } from "@/data/settings";
import { expandTokens, plainText } from "@/lib/richtext";
import { getPolicy } from "@/server/content";
import { isBackendConfigured } from "@/server/firebase/config";
import { getSettings } from "@/server/settings";
import { RichText } from "@/components/ui/RichText";
import { PolicyPage } from "./PolicyPage";

/**
 * One of the long pages (shipping, returns, privacy, terms), written from the owner's saved wording, or the wording that
 * ships with the shop. {{placeholders}} are filled in from the store settings, so prices and days are never typed twice.
 */
export async function PolicyFromContent({ id, crumb, eyebrow, title }: { id: PolicyId; crumb: string; eyebrow: string; title: string }) {
  const [settings, policy] = await Promise.all([getSettings(), getPolicy(id)]);
  const live = isBackendConfigured();
  const tokens = contentTokens(settings, live);
  const sections = policy.sections
    .map((s) => ({ id: s.id, title: expandTokens(s.title, tokens).trim(), text: expandTokens(s.body, tokens) }))
    .filter((s) => s.title && plainText(s.text))
    .map((s) => ({ id: s.id, title: s.title, body: <RichText text={s.text} /> }));
  return <PolicyPage sample={policiesNeedReview(settings, live)} live={live} crumb={crumb} eyebrow={eyebrow} title={title} intro={expandTokens(policy.intro, tokens).trim()} sections={sections} />;
}
