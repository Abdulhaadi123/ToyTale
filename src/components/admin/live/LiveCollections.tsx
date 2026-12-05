"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { PAL, type PaletteName } from "@/data/catalog";
import { ART_KINDS, type ArtKind } from "@/components/product/art/kinds";
import { adminApi, useAdminResource, type CollectionForm, type CollectionRow } from "@/lib/admin/liveApi";
import { Field, Notice, PrimaryButton, SelectField, TextAreaField } from "@/components/ui/Form";
import { ProductArt } from "@/components/product/art";
import { AdminPage, Card, Dialog, Pill, SmallButton, rowCls, tableWrap, td, th } from "../ui";
import { LoadGate } from "./LoadGate";
import { ProductPicker } from "./content/editorKit";

const PALETTES = Object.keys(PAL) as PaletteName[];
const ARTS = [...ART_KINDS].sort();
const BLANK: CollectionForm = { name: "", kicker: "", blurb: "", storyLine: "", art: "giftbox", pal: "sunrise", tint: "#f5dc9a", productIds: [] };

const toForm = (c: CollectionRow): CollectionForm => ({ name: c.name, kicker: c.kicker, blurb: c.blurb, storyLine: c.storyLine, art: c.art, pal: c.pal, tint: c.tint, productIds: [...c.productIds] });

function Tile({ art, pal, tint, className = "h-12 w-12" }: { art: string; pal: string; tint: string; className?: string }) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-xl p-1 ${className}`} style={{ backgroundColor: tint }}>
      <ProductArt art={art as ArtKind} palette={PAL[pal as PaletteName] ?? PAL.sunrise} />
    </span>
  );
}

function CollectionDialog({ collection, onClose, onSaved }: { collection: CollectionRow | null; onClose: () => void; onSaved: (c: CollectionRow, created: boolean) => void }) {
  const [f, setF] = useState<CollectionForm>(() => (collection ? toForm(collection) : BLANK));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<CollectionForm>) => {
    setF((x) => ({ ...x, ...patch }));
    const edited = Object.keys(patch);
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => !edited.some((field) => key === field || key.startsWith(`${field}.`)))));
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setErrors({});
    setFormError("");
    setSaving(true);
    if (collection) {
      const res = await adminApi.updateCollection(collection.id, f);
      setSaving(false);
      if (!res.ok) {
        setErrors(res.fields ?? {});
        return setFormError(res.error);
      }
      onSaved({ ...collection, ...f, art: f.art as ArtKind, pal: f.pal as PaletteName, modified: !collection.custom }, false);
    } else {
      const res = await adminApi.createCollection(f);
      setSaving(false);
      if (!res.ok) {
        setErrors(res.fields ?? {});
        return setFormError(res.error);
      }
      onSaved(res.data.collection, true);
    }
    onClose();
  };

  return (
    <Dialog open onClose={onClose} title={collection ? `Edit ${collection.name}` : "Add a collection"} wide>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
          <div className="grid gap-5">
            <Field label="Name" value={f.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} placeholder="Eid gift guide" />
            <Field label="Small label above the name" optional value={f.kicker} onChange={(e) => set({ kicker: e.target.value })} error={errors.kicker} placeholder="Ages 3–8, or Gifts, wrapped and ready" />
          </div>
          <div className="flex flex-col items-center gap-2 sm:pt-1" aria-hidden="true">
            <Tile art={f.art} pal={f.pal} tint={f.tint} className="h-28 w-28" />
            <span className="text-xs font-semibold text-ink-soft">How it looks</span>
          </div>
        </div>
        <TextAreaField label="A line or two about it" rows={3} value={f.blurb} onChange={(e) => set({ blurb: e.target.value })} error={errors.blurb} />
        <Field label="A short story line" optional value={f.storyLine} onChange={(e) => set({ storyLine: e.target.value })} error={errors.storyLine} hint="Shown in italics after the description. Leave it empty to show nothing." />
        <div className="grid gap-5 sm:grid-cols-3">
          <SelectField label="Picture" value={f.art} onChange={(e) => set({ art: e.target.value })} options={ARTS} error={errors.art} />
          <SelectField label="Colours" value={f.pal} onChange={(e) => set({ pal: e.target.value })} options={PALETTES} error={errors.pal} />
          <Field label="Background colour" value={f.tint} onChange={(e) => set({ tint: e.target.value })} error={errors.tint} placeholder="#f5dc9a" hint="A colour code like #f5dc9a." />
        </div>
        <div>
          <ProductPicker label="The toys, in order (up to 40)" ids={f.productIds} max={40} onChange={(productIds) => set({ productIds })} />
          {errors.productIds && <p className="mt-2 text-sm font-semibold text-clay-deep">{errors.productIds}</p>}
        </div>
        {formError && <Notice tone="error">{formError}</Notice>}
        <div className="flex flex-wrap gap-3">
          <PrimaryButton type="submit" busy={saving}>{collection ? "Save changes" : "Add the collection"}</PrimaryButton>
          <SmallButton onClick={onClose} disabled={saving}>Cancel</SmallButton>
        </div>
      </form>
    </Dialog>
  );
}

/** Collections once Firebase is on: hand-picked sets of toys the owner makes, orders and switches on and off. */
export function LiveCollections() {
  const load = useCallback(() => adminApi.collections(), []);
  const { state, reload, mutate } = useAdminResource(load);
  const [editing, setEditing] = useState<CollectionRow | "new" | null>(null);
  const [removing, setRemoving] = useState<CollectionRow | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const toggle = async (c: CollectionRow, show: boolean) => {
    setBusy(c.id);
    setMessage(null);
    const res = await adminApi.updateCollection(c.id, { hidden: !show });
    setBusy(null);
    if (res.ok) mutate((d) => ({ collections: d.collections.map((x) => (x.id === c.id ? { ...x, hidden: !show } : x)) }));
    else setMessage({ tone: "error", text: res.error });
  };

  const move = async (list: CollectionRow[], from: number, to: number) => {
    if (to < 0 || to >= list.length) return;
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    mutate(() => ({ collections: next }));
    setMessage(null);
    const res = await adminApi.reorderCollections(next.map((c) => c.id));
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
    const res = await adminApi.removeCollection(c.id);
    setBusy(null);
    if (!res.ok) return setMessage({ tone: "error", text: res.error });
    if (res.data.result === "deleted") {
      mutate((d) => ({ collections: d.collections.filter((x) => x.id !== c.id) }));
      setMessage({ tone: "success", text: `“${c.name}” was deleted.` });
    } else {
      reload();
      setMessage({ tone: "success", text: `“${c.name}” is back to how it came with the shop.` });
    }
  };

  return (
    <LoadGate state={state} reload={reload}>
      {({ collections }) => (
        <AdminPage
          title="Collections"
          intro="Hand-picked sets of toys, like “The Builders” or “Eid gift guide”. Make your own, choose the toys, change the order, or switch one off. Shoppers find them under Collections and on the home page."
          actions={
            <SmallButton tone="dark" onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Add a collection
            </SmallButton>
          }
        >
          {message && <Notice tone={message.tone} className="mb-5">{message.text}</Notice>}
          <Card flush>
            <div className={tableWrap}>
              <table className="w-full min-w-[52rem]">
                <caption className="sr-only">Collections</caption>
                <thead>
                  <tr>
                    <th className={th}><span className="sr-only">Order</span></th>
                    <th className={th}>Collection</th>
                    <th className={th}>Toys</th>
                    <th className={th}>In the shop</th>
                    <th className={th}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {collections.map((c, i) => (
                    <tr key={c.id} className={rowCls}>
                      <td className={`${td} w-24`}>
                        <span className="flex items-center gap-0.5">
                          <button type="button" onClick={() => void move(collections, i, i - 1)} disabled={i === 0} aria-label={`Move ${c.name} up`} className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-30 disabled:hover:bg-transparent"><ArrowUp className="h-4 w-4" /></button>
                          <button type="button" onClick={() => void move(collections, i, i + 1)} disabled={i === collections.length - 1} aria-label={`Move ${c.name} down`} className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-30 disabled:hover:bg-transparent"><ArrowDown className="h-4 w-4" /></button>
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
                            <p className="max-w-[26rem] truncate text-xs text-ink-soft">{c.kicker || c.blurb}</p>
                          </div>
                        </div>
                      </td>
                      <td className={`${td} tabular-nums`}>{c.productIds.length}</td>
                      <td className={td}>
                        <label className="inline-flex cursor-pointer items-center gap-3">
                          <input type="checkbox" role="switch" checked={!c.hidden} disabled={busy !== null} onChange={(e) => void toggle(c, e.target.checked)} className="peer sr-only" />
                          <span aria-hidden="true" className="relative h-7 w-12 rounded-full bg-ink/20 transition-colors peer-checked:bg-sage-deep peer-disabled:opacity-60 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-bone after:transition-transform peer-checked:after:translate-x-5" />
                          <span className="text-sm font-semibold"><span className="sr-only">{c.name}: </span>{c.hidden ? <Pill tone="neutral">Hidden</Pill> : <Pill tone="good">Shown</Pill>}</span>
                        </label>
                      </td>
                      <td className={`${td} text-right`}>
                        <span className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-ink/10"><Pencil className="h-4 w-4" /></button>
                          {(c.custom || c.modified || c.hidden) && (
                            <button type="button" onClick={() => setRemoving(c)} disabled={busy !== null} aria-label={c.custom ? `Delete ${c.name}` : `Put ${c.name} back to normal`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-40">
                              {c.custom ? <Trash2 className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
                            </button>
                          )}
                          {!c.hidden && <Link href={`/collections/${c.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold underline-offset-4 hover:underline">View <ExternalLink className="h-3.5 w-3.5" /></Link>}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <p className="mt-5 max-w-[66ch] text-sm leading-relaxed text-ink-soft">
            The collections that came with the shop can be edited and switched off but not deleted. One you made can be deleted. A toy that is not on sale (hidden or deleted) is skipped in the shop, so a collection never shows a broken toy.
          </p>

          {editing && (
            <CollectionDialog
              key={editing === "new" ? "new" : editing.id}
              collection={editing === "new" ? null : editing}
              onClose={() => setEditing(null)}
              onSaved={(c, created) => {
                mutate((d) => ({ collections: created ? [...d.collections, c] : d.collections.map((x) => (x.id === c.id ? c : x)) }));
                setMessage({ tone: "success", text: created ? `“${c.name}” was added. Shoppers can see it now.` : `Saved. “${c.name}” is updated in the shop.` });
              }}
            />
          )}
          <Dialog open={!!removing} onClose={() => setRemoving(null)} title={removing?.custom ? `Delete ${removing.name}?` : `Put ${removing?.name ?? "it"} back to normal?`}>
            <p className="text-[0.95rem] leading-relaxed text-ink-soft">
              {removing?.custom ? "The collection is removed from the shop. The toys in it stay on sale. It can't be undone." : "Your changes to this collection are removed and it looks like it did when it came with the shop."}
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
