"use client";

import { useCallback, useState } from "react";
import { contentValue, withContent, type ContentKey } from "@/data/content";
import { adminApi, useAdminResource, type ContentView } from "@/lib/admin/liveApi";
import { AdminPage } from "../ui";
import { LoadGate } from "./LoadGate";
import { FaqEditor } from "./content/FaqEditor";
import { FeaturedEditor, HeroEditor } from "./content/HomeEditors";
import { LinksEditor } from "./content/LinksEditor";
import { PolicyEditors } from "./content/PolicyEditors";
import { PlaceholderHelp } from "./content/editorKit";

const TABS = [
  { id: "home", label: "Home page" },
  { id: "faq", label: "FAQ" },
  { id: "policies", label: "Policy pages" },
  { id: "links", label: "Footer & search" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** Everything on the shop's pages that is words: the home opening, the FAQ, the policy pages, the footer and the search suggestions. */
export function LiveContent() {
  const load = useCallback(() => adminApi.content(), []);
  const { state, reload, mutate } = useAdminResource(load);
  const [tab, setTab] = useState<TabId>("home");

  const saved = (key: ContentKey, data: unknown) =>
    mutate((v: ContentView) => ({ ...v, content: withContent(v.content, key, data), saved: { ...v.saved, [key]: new Date().toISOString() } }));
  const reset = (key: ContentKey) =>
    mutate((v: ContentView) => {
      const { [key]: _gone, ...rest } = v.saved;
      void _gone;
      return { ...v, content: withContent(v.content, key, contentValue(v.defaults, key)), saved: rest };
    });

  return (
    <LoadGate state={state} reload={reload}>
      {(view) => {
        const part = <T,>(key: ContentKey) => ({
          value: contentValue(view.content, key) as T,
          original: contentValue(view.defaults, key) as T,
          savedAt: view.saved[key],
          onSaved: saved,
          onReset: reset,
        });
        return (
          <AdminPage title="Pages & text" intro="Change the words on your shop without anyone touching the code. Each part saves on its own and shows on your shop straight away. You can always go back to the original text.">
            <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Which page">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`h-10 rounded-full px-5 text-sm font-bold transition-colors ${tab === t.id ? "bg-ink text-bone" : "bg-bone ring-1 ring-ink/15 hover:ring-ink/40"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="mb-6">
              <PlaceholderHelp tokens={view.tokens} />
            </div>
            <div className="space-y-6">
              {tab === "home" && (
                <>
                  <HeroEditor {...part<typeof view.content.hero>("hero")} />
                  <FeaturedEditor {...part<typeof view.content.featured>("featured")} />
                </>
              )}
              {tab === "faq" && <FaqEditor {...part<typeof view.content.faq>("faq")} />}
              {tab === "policies" && <PolicyEditors view={view} onSaved={saved} onReset={reset} />}
              {tab === "links" && <LinksEditor {...part<typeof view.content.links>("links")} />}
            </div>
          </AdminPage>
        );
      }}
    </LoadGate>
  );
}
