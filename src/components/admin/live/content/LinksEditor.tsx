"use client";

import { useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import type { LinkItem, LinksContent } from "@/data/content";
import { adminApi } from "@/lib/admin/liveApi";
import { Field, TextAreaField } from "@/components/ui/Form";
import { SmallButton } from "../../ui";
import { RowTools, SectionEditor, move, removeAt, replaceAt, type PartProps } from "./editorKit";

function LinkList({ title, links, onChange, errors, prefix }: { title: string; links: LinkItem[]; onChange: (links: LinkItem[]) => void; errors: Record<string, string>; prefix: string }) {
  return (
    <div className="rounded-2xl bg-paper p-4 ring-1 ring-ink/10">
      <p className="mb-3 font-display font-extrabold">{title}</p>
      <div className="space-y-4">
        {links.map((l, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
              <Field label="Words" value={l.label} onChange={(e) => onChange(replaceAt(links, i, { ...l, label: e.target.value }))} error={errors[`${prefix}.${i}.label`]} />
              <Field label="Goes to" value={l.href} onChange={(e) => onChange(replaceAt(links, i, { ...l, href: e.target.value }))} error={errors[`${prefix}.${i}.href`]} placeholder="/shop" />
            </div>
            <div className="pt-8">
              <RowTools index={i} count={links.length} onMove={(to) => onChange(move(links, i, to))} onRemove={() => onChange(removeAt(links, i))} label={`link ${l.label || i + 1}`} />
            </div>
          </div>
        ))}
        {links.length < 12 && (
          <SmallButton onClick={() => onChange([...links, { label: "", href: "" }])}>
            <Plus className="h-4 w-4" /> Add a link
          </SmallButton>
        )}
      </div>
    </div>
  );
}

/** The footer's link columns and line, and the words suggested when someone opens the search box. */
export function LinksEditor(props: PartProps<LinksContent>) {
  const [filling, setFilling] = useState(false);
  const [fillNote, setFillNote] = useState("");
  return (
    <SectionEditor
      contentKey="links"
      title="Footer links and search suggestions"
      viewHref="/"
      intro="The three link columns and the short line in the footer of every page, and the popular searches shown when someone clicks the search box. Pages on your shop start with /, for example /shop or /faq."
      {...props}
    >
      {(d, set, e) => (
        <div className="space-y-6">
          <TextAreaField
            label="Line under the logo in the footer"
            rows={3}
            value={d.footerBlurb}
            onChange={(ev) => set({ ...d, footerBlurb: ev.target.value })}
            error={e.footerBlurb}
            hint="You can use {{paymentNamesOr}}, {{storeName}} and the other words that fill themselves in."
          />
          <div className="grid gap-5 lg:grid-cols-3">
            <LinkList title="“Shop” column" links={d.shop} onChange={(shop) => set({ ...d, shop })} errors={e} prefix="shop" />
            <LinkList title="“Customer care” column" links={d.care} onChange={(care) => set({ ...d, care })} errors={e} prefix="care" />
            <LinkList title="“Company” column" links={d.company} onChange={(company) => set({ ...d, company })} errors={e} prefix="company" />
          </div>
          <div className="rounded-2xl bg-paper p-4 ring-1 ring-ink/10">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className="font-display font-extrabold">Popular searches (up to 12)</p>
              <SmallButton
                disabled={filling}
                onClick={async () => {
                  setFilling(true);
                  setFillNote("");
                  const res = await adminApi.searches(30);
                  setFilling(false);
                  if (!res.ok) return setFillNote(res.error);
                  const top = res.data.rows.filter((r) => r.noResults === 0).slice(0, 8).map((r) => r.term);
                  if (!top.length) return setFillNote("No searches that found something have been saved yet. Visitors' searches appear here once they start using the search box.");
                  set({ ...d, popularSearches: top });
                  setFillNote(`Filled in with your ${top.length} most searched words from the last 30 days. Press Save to keep them.`);
                }}
              >
                <Sparkles className="h-4 w-4" /> Use my most searched words
              </SmallButton>
            </div>
            {fillNote && <p className="mb-3 text-sm text-ink-soft" role="status">{fillNote}</p>}
            <div className="space-y-3">
              {d.popularSearches.map((t, i) => (
                <div key={i} className="flex items-start gap-2">
                  <Field label={`Search ${i + 1}`} className="flex-1" value={t} onChange={(ev) => set({ ...d, popularSearches: replaceAt(d.popularSearches, i, ev.target.value) })} error={e[`popularSearches.${i}`]} />
                  <div className="pt-8">
                    <RowTools index={i} count={d.popularSearches.length} onMove={(to) => set({ ...d, popularSearches: move(d.popularSearches, i, to) })} onRemove={() => set({ ...d, popularSearches: removeAt(d.popularSearches, i) })} label={`search ${t || i + 1}`} />
                  </div>
                </div>
              ))}
              {d.popularSearches.length < 12 && (
                <SmallButton onClick={() => set({ ...d, popularSearches: [...d.popularSearches, ""] })}>
                  <Plus className="h-4 w-4" /> Add a search
                </SmallButton>
              )}
            </div>
          </div>
        </div>
      )}
    </SectionEditor>
  );
}
