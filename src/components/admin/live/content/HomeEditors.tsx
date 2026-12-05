"use client";

import { Plus } from "lucide-react";
import type { FeaturedContent, HeroContent } from "@/data/content";
import { Field, TextAreaField } from "@/components/ui/Form";
import { SmallButton } from "../../ui";
import { ProductPicker, RowTools, SectionEditor, move, removeAt, replaceAt, type PartProps } from "./editorKit";

/** The big opening of the home page: headline, words, buttons and the toys on the hills. */
export function HeroEditor(props: PartProps<HeroContent>) {
  return (
    <SectionEditor
      contentKey="hero"
      title="Home page opening"
      viewHref="/"
      intro="The headline, words and buttons people see first. Words in double curly brackets, like {{returnDays}}, fill themselves in from your Settings."
      {...props}
    >
      {(d, set, e) => (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Small line above the headline" optional className="sm:col-span-2" value={d.eyebrow} onChange={(ev) => set({ ...d, eyebrow: ev.target.value })} error={e.eyebrow} />
          <Field label="Headline" className="sm:col-span-2" value={d.title} onChange={(ev) => set({ ...d, title: ev.target.value })} error={e.title} />
          <TextAreaField label="Text under the headline" rows={3} className="sm:col-span-2" value={d.subtitle} onChange={(ev) => set({ ...d, subtitle: ev.target.value })} error={e.subtitle} />
          <Field label="Main button: words" value={d.primaryLabel} onChange={(ev) => set({ ...d, primaryLabel: ev.target.value })} error={e.primaryLabel} />
          <Field
            label="Main button: goes to"
            value={d.primaryHref}
            onChange={(ev) => set({ ...d, primaryHref: ev.target.value })}
            error={e.primaryHref}
            hint="A page on your shop starts with /, for example /shop or /category/wooden-toys."
          />
          <Field
            label="Second button: words"
            optional
            className="sm:col-span-2"
            value={d.secondaryLabel}
            onChange={(ev) => set({ ...d, secondaryLabel: ev.target.value })}
            error={e.secondaryLabel}
            hint="This button scrolls down to the “shop by age” part of the page. Leave it empty to hide it."
          />
          <div className="sm:col-span-2">
            <p className="mb-2 font-display text-[0.95rem] font-bold">Short points under the buttons (up to 3)</p>
            <div className="space-y-3">
              {d.chips.map((chip, i) => (
                <div key={i} className="flex items-start gap-3">
                  <Field label={`Point ${i + 1}`} className="flex-1" value={chip} onChange={(ev) => set({ ...d, chips: replaceAt(d.chips, i, ev.target.value) })} error={e[`chips.${i}`]} />
                  <div className="pt-8">
                    <RowTools index={i} count={d.chips.length} onMove={(to) => set({ ...d, chips: move(d.chips, i, to) })} onRemove={() => set({ ...d, chips: removeAt(d.chips, i) })} label={`point ${i + 1}`} />
                  </div>
                </div>
              ))}
              {d.chips.length < 3 && (
                <SmallButton onClick={() => set({ ...d, chips: [...d.chips, ""] })}>
                  <Plus className="h-4 w-4" /> Add a point
                </SmallButton>
              )}
            </div>
          </div>
          <div className="sm:col-span-2">
            <ProductPicker label="Toys shown on the hills (up to 3, on wide screens)" ids={d.picks} max={3} onChange={(picks) => set({ ...d, picks })} />
            {e.picks && <p className="mt-2 text-sm font-semibold text-clay-deep">{e.picks}</p>}
          </div>
        </div>
      )}
    </SectionEditor>
  );
}

/** The sideways-scrolling row of hand-picked toys on the home page. */
export function FeaturedEditor(props: PartProps<FeaturedContent>) {
  return (
    <SectionEditor
      contentKey="featured"
      title="Hand-picked toys row"
      viewHref="/"
      intro="The row of toys that scrolls sideways on the home page. A toy that is sold out is skipped, and popular toys fill in so the row is never short."
      {...props}
    >
      {(d, set, e) => (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Small line above the heading" optional value={d.eyebrow} onChange={(ev) => set({ ...d, eyebrow: ev.target.value })} error={e.eyebrow} />
          <Field label="Heading" value={d.title} onChange={(ev) => set({ ...d, title: ev.target.value })} error={e.title} />
          <Field label="Button words" value={d.buttonLabel} onChange={(ev) => set({ ...d, buttonLabel: ev.target.value })} error={e.buttonLabel} hint="The button goes to the whole shop." />
          <div className="sm:col-span-2">
            <ProductPicker label="The toys, in order (up to 12)" ids={d.productIds} max={12} onChange={(productIds) => set({ ...d, productIds })} />
            {e.productIds && <p className="mt-2 text-sm font-semibold text-clay-deep">{e.productIds}</p>}
          </div>
        </div>
      )}
    </SectionEditor>
  );
}
