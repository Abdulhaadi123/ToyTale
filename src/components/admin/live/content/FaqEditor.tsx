"use client";

import { Plus } from "lucide-react";
import type { FaqGroup } from "@/data/content";
import { Field, TextAreaField } from "@/components/ui/Form";
import { SmallButton } from "../../ui";
import { FormatHelp, RowTools, SectionEditor, move, removeAt, replaceAt, type PartProps } from "./editorKit";

/** The FAQ page: groups of questions with their answers. */
export function FaqEditor(props: PartProps<FaqGroup[]>) {
  return (
    <SectionEditor
      contentKey="faq"
      title="Frequently asked questions"
      viewHref="/faq"
      intro="Group the questions, write the answers, and put them in the order you like. A question whose answer comes out empty (for example one about a payment method you do not offer) is left out automatically."
      {...props}
    >
      {(groups, set, e) => (
        <div className="space-y-8">
          {groups.map((g, gi) => (
            <fieldset key={gi} className="rounded-[1.5rem] bg-paper p-5 ring-1 ring-ink/10">
              <legend className="sr-only">Group {gi + 1}</legend>
              <div className="flex items-start gap-3">
                <Field label="Group name" className="flex-1" value={g.title} onChange={(ev) => set(replaceAt(groups, gi, { ...g, title: ev.target.value }))} error={e[`${gi}.title`]} />
                <div className="pt-8">
                  <RowTools index={gi} count={groups.length} onMove={(to) => set(move(groups, gi, to))} onRemove={() => set(removeAt(groups, gi))} label={`group ${g.title || gi + 1}`} canRemove={groups.length > 1} />
                </div>
              </div>
              {e[`${gi}.items`] && <p className="mt-2 text-sm font-semibold text-clay-deep">{e[`${gi}.items`]}</p>}
              <div className="mt-5 space-y-4">
                {g.items.map((it, ii) => (
                  <div key={ii} className="rounded-2xl bg-bone p-4 ring-1 ring-ink/8">
                    <div className="flex items-start gap-3">
                      <Field
                        label="Question"
                        className="flex-1"
                        value={it.q}
                        onChange={(ev) => set(replaceAt(groups, gi, { ...g, items: replaceAt(g.items, ii, { ...it, q: ev.target.value }) }))}
                        error={e[`${gi}.items.${ii}.q`]}
                      />
                      <div className="pt-8">
                        <RowTools
                          index={ii}
                          count={g.items.length}
                          onMove={(to) => set(replaceAt(groups, gi, { ...g, items: move(g.items, ii, to) }))}
                          onRemove={() => set(replaceAt(groups, gi, { ...g, items: removeAt(g.items, ii) }))}
                          label={`question ${it.q || ii + 1}`}
                          canRemove={g.items.length > 1}
                        />
                      </div>
                    </div>
                    <TextAreaField
                      label="Answer"
                      rows={4}
                      className="mt-4"
                      value={it.a}
                      onChange={(ev) => set(replaceAt(groups, gi, { ...g, items: replaceAt(g.items, ii, { ...it, a: ev.target.value }) }))}
                      error={e[`${gi}.items.${ii}.a`]}
                    />
                  </div>
                ))}
                <SmallButton onClick={() => set(replaceAt(groups, gi, { ...g, items: [...g.items, { q: "", a: "" }] }))}>
                  <Plus className="h-4 w-4" /> Add a question
                </SmallButton>
              </div>
            </fieldset>
          ))}
          <SmallButton onClick={() => set([...groups, { title: "", items: [{ q: "", a: "" }] }])}>
            <Plus className="h-4 w-4" /> Add a group
          </SmallButton>
          <FormatHelp />
        </div>
      )}
    </SectionEditor>
  );
}
