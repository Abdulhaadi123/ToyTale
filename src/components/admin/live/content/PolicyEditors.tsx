"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { POLICY_IDS, type ContentKey, type PolicyContent, type PolicyId } from "@/data/content";
import type { ContentView } from "@/lib/admin/liveApi";
import { Field, TextAreaField } from "@/components/ui/Form";
import { SmallButton } from "../../ui";
import { FormatHelp, RowTools, SectionEditor, move, removeAt, replaceAt } from "./editorKit";

const POLICY_NAMES: Record<PolicyId, string> = {
  shipping: "Shipping & delivery",
  returns: "Returns & refunds",
  privacy: "Privacy policy",
  terms: "Terms & conditions",
};

/** The four long pages: shipping, returns, privacy and terms. */
export function PolicyEditors({ view, onSaved, onReset }: { view: ContentView; onSaved: (key: ContentKey, data: unknown) => void; onReset: (key: ContentKey) => void }) {
  const [id, setId] = useState<PolicyId>("shipping");
  const key = `policy-${id}` as const;
  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Which page">
        {POLICY_IDS.map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={id === p}
            onClick={() => setId(p)}
            className={`h-10 rounded-full px-5 text-sm font-bold transition-colors ${id === p ? "bg-ink text-bone" : "bg-bone ring-1 ring-ink/15 hover:ring-ink/40"}`}
          >
            {POLICY_NAMES[p]}
            {view.saved[`policy-${p}` as const] ? " ·" : ""}
          </button>
        ))}
      </div>
      <SectionEditor<PolicyContent>
        key={id}
        contentKey={key}
        title={POLICY_NAMES[id]}
        viewHref={`/${id}`}
        intro="These pages start with standard text for an online toy shop. Read each section, change what does not fit your business, and then tick the box in Settings that says you have checked them, so the “sample policy” notice goes away."
        value={view.content.policies[id]}
        original={view.defaults.policies[id]}
        savedAt={view.saved[key]}
        onSaved={onSaved}
        onReset={onReset}
      >
        {(d, set, e) => (
          <div className="space-y-5">
            <TextAreaField label="Short introduction" rows={2} value={d.intro} onChange={(ev) => set({ ...d, intro: ev.target.value })} error={e.intro} />
            {e.sections && <p className="text-sm font-semibold text-clay-deep">{e.sections}</p>}
            {d.sections.map((s, i) => (
              <div key={i} className="rounded-2xl bg-paper p-4 ring-1 ring-ink/10">
                <div className="flex items-start gap-3">
                  <Field label="Section title" className="flex-1" value={s.title} onChange={(ev) => set({ ...d, sections: replaceAt(d.sections, i, { ...s, title: ev.target.value }) })} error={e[`sections.${i}.title`]} />
                  <div className="pt-8">
                    <RowTools
                      index={i}
                      count={d.sections.length}
                      onMove={(to) => set({ ...d, sections: move(d.sections, i, to) })}
                      onRemove={() => set({ ...d, sections: removeAt(d.sections, i) })}
                      label={`section ${s.title || i + 1}`}
                      canRemove={d.sections.length > 1}
                    />
                  </div>
                </div>
                <TextAreaField label="Text" rows={7} className="mt-4" value={s.body} onChange={(ev) => set({ ...d, sections: replaceAt(d.sections, i, { ...s, body: ev.target.value }) })} error={e[`sections.${i}.body`]} />
              </div>
            ))}
            <SmallButton onClick={() => set({ ...d, sections: [...d.sections, { id: "", title: "", body: "" }] })}>
              <Plus className="h-4 w-4" /> Add a section
            </SmallButton>
            <FormatHelp />
          </div>
        )}
      </SectionEditor>
    </div>
  );
}
