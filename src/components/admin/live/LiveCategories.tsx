"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { PAL, type PaletteName } from "@/data/catalog";
import { ART_KINDS, type ArtKind } from "@/components/product/art/kinds";
import { adminApi, useAdminResource, type CategoryForm, type CategoryRow } from "@/lib/admin/liveApi";
import { Field, Notice, PrimaryButton, SelectField, TextAreaField } from "@/components/ui/Form";
import { ProductArt } from "@/components/product/art";
import { AdminPage, Card, Dialog, Pill, SmallButton, rowCls, tableWrap, td, th } from "../ui";
import { LoadGate } from "./LoadGate";

const PALETTES = Object.keys(PAL) as PaletteName[];
const ARTS = [...ART_KINDS].sort();
const BLANK: CategoryForm = { name: "", blurb: "", guide: ["", ""], art: "giftbox", pal: "sunrise", tint: "#f5dc9a" };

const toForm = (c: CategoryRow): CategoryForm => ({ name: c.name, blurb: c.blurb, guide: [...c.guide] as [string, string], art: c.art, pal: c.pal, tint: c.tint });

/** The little picture that stands for a category, on its tinted square. */
function Tile({ art, pal, tint, className = "h-12 w-12" }: { art: string; pal: string; tint: string; className?: string }) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-xl p-1 ${className}`} style={{ backgroundColor: tint }}>
      <ProductArt art={art as ArtKind} palette={PAL[pal as PaletteName] ?? PAL.sunrise} />
    </span>
  );
}

function CategoryDialog({ category, onClose, onSaved }: { category: CategoryRow | null; onClose: () => void; onSaved: (c: CategoryRow, created: boolean) => void }) {
  const [f, setF] = useState<CategoryForm>(() => (category ? toForm(category) : BLANK));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<CategoryForm>) => {
    setF((x) => ({ ...x, ...patch }));
    // a message goes away as soon as its field is edited
    const edited = Object.keys(patch);
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => !edited.some((field) => key === field || key.startsWith(`${field}.`)))));
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setErrors({});
    setFormError("");
    setSaving(true);
    if (category) {
      const res = await adminApi.updateCategory(category.id, f);
      setSaving(false);
      if (!res.ok) {
        setErrors(res.fields ?? {});
        return setFormError(res.error);
      }
      onSaved({ ...category, ...f, guide: f.guide, art: f.art as ArtKind, pal: f.pal as PaletteName, modified: !category.custom }, false);
    } else {
      const res = await adminApi.createCategory(f);
      setSaving(false);
      if (!res.ok) {
        setErrors(res.fields ?? {});
        return setFormError(res.error);
      }
      onSaved(res.data.category, true);
    }
    onClose();
  };

  return (
    <Dialog open onClose={onClose} title={category ? `Edit ${category.name}` : "Add a category"} wide>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
          <div className="grid gap-5">
            <Field label="Name" value={f.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} placeholder="Eid gifts" />
            <Field label="One short line about it" value={f.blurb} onChange={(e) => set({ blurb: e.target.value })} error={errors.blurb} hint="Shown on the category tile and in menus." />
          </div>
          <div className="flex flex-col items-center gap-2 sm:pt-1" aria-hidden="true">
            <Tile art={f.art} pal={f.pal} tint={f.tint} className="h-28 w-28" />
            <span className="text-xs font-semibold text-ink-soft">How it looks</span>
          </div>
        </div>
        <TextAreaField label="Buying guide, first paragraph" rows={3} value={f.guide[0]} onChange={(e) => set({ guide: [e.target.value, f.guide[1]] })} error={errors["guide.0"]} hint="Shown on the category page. Good for search engines too: say what to look for." />
        <TextAreaField label="Buying guide, second paragraph" optional rows={3} value={f.guide[1]} onChange={(e) => set({ guide: [f.guide[0], e.target.value] })} error={errors["guide.1"]} />
        <div className="grid gap-5 sm:grid-cols-3">
          <SelectField label="Picture" value={f.art} onChange={(e) => set({ art: e.target.value })} options={ARTS} error={errors.art} />
          <SelectField label="Colours" value={f.pal} onChange={(e) => set({ pal: e.target.value })} options={PALETTES} error={errors.pal} />
          <Field label="Background colour" value={f.tint} onChange={(e) => set({ tint: e.target.value })} error={errors.tint} placeholder="#f5dc9a" hint="A colour code like #f5dc9a." />
        </div>
        {formError && <Notice tone="error">{formError}</Notice>}
        <div className="flex flex-wrap gap-3">
          <PrimaryButton type="submit" busy={saving}>{category ? "Save changes" : "Add the category"}</PrimaryButton>
          <SmallButton onClick={onClose} disabled={saving}>Cancel</SmallButton>
        </div>
      </form>
    </Dialog>
  );
}

/** Categories once Firebase is on: add your own, rename, reorder, switch one off, delete one you made. */
export function LiveCategories() {
  const load = useCallback(() => adminApi.categories(), []);
  const { state, reload, mutate } = useAdminResource(load);
  const [editing, setEditing] = useState<CategoryRow | "new" | null>(null);
  const [removing, setRemoving] = useState<CategoryRow | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const toggle = async (id: string, hide: boolean, hidden: string[]) => {
    const next = hide ? [...new Set([...hidden, id])] : hidden.filter((x) => x !== id);
    setBusy(id);
    setMessage(null);
    const res = await adminApi.saveSettings({ hiddenCategories: next });
    setBusy(null);
    if (res.ok) mutate((d) => ({ ...d, hidden: res.data.settings.hiddenCategories }));
    else setMessage({ tone: "error", text: res.error });
  };

  const move = async (list: CategoryRow[], from: number, to: number) => {
    if (to < 0 || to >= list.length) return;
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    mutate((d) => ({ ...d, categories: next }));
    setMessage(null);
    const res = await adminApi.reorderCategories(next.map((c) => c.id));
    if (!res.ok) {
      setMessage({ tone: "error", text: res.error });
      reload();
    }
  };

  const confirmRemove = async () => {
    const c = removing;
    setRemoving(null);
    if (!c) return;
    setBusy(c.id);
    const res = await adminApi.removeCategory(c.id);
    setBusy(null);
    if (!res.ok) return setMessage({ tone: "error", text: res.error });
    if (res.data.result === "deleted") {
      mutate((d) => ({ ...d, categories: d.categories.filter((x) => x.id !== c.id), hidden: d.hidden.filter((x) => x !== c.id) }));
      setMessage({ tone: "success", text: `“${c.name}” was deleted.` });
    } else {
      reload();
      setMessage({ tone: "success", text: `“${c.name}” is back to how it came with the shop.` });
    }
  };

  return (
    <LoadGate state={state} reload={reload}>
      {({ categories, hidden }) => (
        <AdminPage
          title="Categories"
          intro="The categories shoppers browse. Add your own, rename them, change their order, and switch one off (its toys stay on sale). The order here is the order in the menus, the filters and the home page."
          actions={
            <SmallButton tone="dark" onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Add a category
            </SmallButton>
          }
        >
          {message && <Notice tone={message.tone} className="mb-5">{message.text}</Notice>}
          <Card flush>
            <div className={tableWrap}>
              <table className="w-full min-w-[52rem]">
                <caption className="sr-only">Categories</caption>
                <thead>
                  <tr>
                    <th className={th}><span className="sr-only">Order</span></th>
                    <th className={th}>Category</th>
                    <th className={th}>Toys</th>
                    <th className={th}>In menu and filters</th>
                    <th className={th}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c, i) => {
                    const off = hidden.includes(c.id);
                    return (
                      <tr key={c.id} className={rowCls}>
                        <td className={`${td} w-24`}>
                          <span className="flex items-center gap-0.5">
                            <button type="button" onClick={() => void move(categories, i, i - 1)} disabled={i === 0} aria-label={`Move ${c.name} up`} className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-30 disabled:hover:bg-transparent"><ArrowUp className="h-4 w-4" /></button>
                            <button type="button" onClick={() => void move(categories, i, i + 1)} disabled={i === categories.length - 1} aria-label={`Move ${c.name} down`} className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-30 disabled:hover:bg-transparent"><ArrowDown className="h-4 w-4" /></button>
                          </span>
                        </td>
                        <td className={td}>
                          <div className="flex items-center gap-3.5">
                            <Tile art={c.art} pal={c.pal} tint={c.tint} />
                            <div className="min-w-0">
                              <p className="flex flex-wrap items-center gap-2 font-bold">
                                {c.name}
                                {c.custom && <Pill tone="info">Yours</Pill>}
                                {c.modified && <Pill tone="warn">Edited</Pill>}
                              </p>
                              <p className="max-w-[26rem] truncate text-xs text-ink-soft">{c.blurb}</p>
                            </div>
                          </div>
                        </td>
                        <td className={`${td} tabular-nums`}>{c.productCount}</td>
                        <td className={td}>
                          <label className="inline-flex cursor-pointer items-center gap-3">
                            <input type="checkbox" role="switch" checked={!off} disabled={busy !== null} onChange={(e) => void toggle(c.id, !e.target.checked, hidden)} className="peer sr-only" />
                            <span aria-hidden="true" className="relative h-7 w-12 rounded-full bg-ink/20 transition-colors peer-checked:bg-sage-deep peer-disabled:opacity-60 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-bone after:transition-transform peer-checked:after:translate-x-5" />
                            <span className="text-sm font-semibold"><span className="sr-only">{c.name}: </span>{off ? <Pill tone="neutral">Hidden</Pill> : <Pill tone="good">Shown</Pill>}</span>
                          </label>
                        </td>
                        <td className={`${td} text-right`}>
                          <span className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-ink/10"><Pencil className="h-4 w-4" /></button>
                            {(c.custom || c.modified) && (
                              <button type="button" onClick={() => setRemoving(c)} disabled={busy !== null} aria-label={c.custom ? `Delete ${c.name}` : `Put ${c.name} back to normal`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-40">
                                {c.custom ? <Trash2 className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
                              </button>
                            )}
                            <Link href={`/category/${c.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold underline-offset-4 hover:underline">View <ExternalLink className="h-3.5 w-3.5" /></Link>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          <p className="mt-5 max-w-[66ch] text-sm leading-relaxed text-ink-soft">
            The categories that came with the shop can be edited and switched off but not deleted. A category you made can be deleted once no toy is in it. Put a toy in a category from the product&rsquo;s edit window in Products.
          </p>

          {editing && (
            <CategoryDialog
              key={editing === "new" ? "new" : editing.id}
              category={editing === "new" ? null : editing}
              onClose={() => setEditing(null)}
              onSaved={(c, created) => {
                mutate((d) => ({ ...d, categories: created ? [...d.categories, c] : d.categories.map((x) => (x.id === c.id ? c : x)) }));
                setMessage({ tone: "success", text: created ? `“${c.name}” was added. Shoppers can see it now.` : `Saved. “${c.name}” is updated in the shop.` });
              }}
            />
          )}
          <Dialog open={!!removing} onClose={() => setRemoving(null)} title={removing?.custom ? `Delete ${removing.name}?` : `Put ${removing?.name ?? "it"} back to normal?`}>
            <p className="text-[0.95rem] leading-relaxed text-ink-soft">
              {removing?.custom
                ? "The category is removed from the shop. This only works when no toy is in it. It can't be undone."
                : "Your changes to this category are removed and it looks like it did when it came with the shop. Its toys are not affected."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <SmallButton tone="danger" onClick={() => void confirmRemove()}>{removing?.custom ? "Yes, delete it" : "Yes, put it back"}</SmallButton>
              <SmallButton onClick={() => setRemoving(null)}>Keep it</SmallButton>
            </div>
          </Dialog>
        </AdminPage>
      )}
    </LoadGate>
  );
}
