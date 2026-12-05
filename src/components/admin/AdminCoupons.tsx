"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { CategoryId } from "@/data/catalog";
import { useCatalog } from "@/components/backend/CatalogProvider";
import type { Coupon } from "@/data/coupons";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";
import { useAdminStore } from "@/store/useAdminStore";
import { CheckField, Field, SelectField } from "@/components/ui/Form";
import { AdminPage, Card, Dialog, Pill, SmallButton, rowCls, tableWrap, td, th } from "./ui";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { LiveCoupons } from "./live/LiveCoupons";

const TYPE_LABEL: Record<Coupon["type"], string> = { percent: "Percent off", fixed: "Rs off", "free-shipping": "Free delivery" };
const describe = (c: Coupon) => (c.type === "percent" ? `${c.value}% off` : c.type === "fixed" ? `${formatPKR(c.value)} off` : "Free standard delivery");

interface Draft { code: string; label: string; type: Coupon["type"]; value: string; minSubtotal: string; maxDiscount: string; categories: CategoryId[]; active: boolean }
const blank = (): Draft => ({ code: "", label: "", type: "percent", value: "10", minSubtotal: "0", maxDiscount: "", categories: [], active: true });
const toDraft = (c: Coupon): Draft => ({ code: c.code, label: c.label, type: c.type, value: String(c.value), minSubtotal: String(c.minSubtotal), maxDiscount: c.maxDiscount ? String(c.maxDiscount) : "", categories: c.categories ?? [], active: c.active });

function CouponForm({ initial, existing, onClose }: { initial: Draft; existing?: string; onClose: () => void }) {
  const { categories } = useCatalog();
  const coupons = useAdminStore((s) => s.coupons);
  const upsert = useAdminStore((s) => s.upsertCoupon);
  const [d, setD] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    const code = d.code.trim().toUpperCase();
    const value = Number(d.value);
    if (!/^[A-Z0-9]{3,16}$/.test(code)) err.code = "Use 3 to 16 letters or numbers.";
    else if (!existing && coupons.some((c) => c.code === code)) err.code = "That code already exists.";
    if (d.label.trim().length < 3) err.label = "Describe the offer in a few words.";
    if (d.type !== "free-shipping" && !(value > 0)) err.value = "Enter an amount above zero.";
    if (d.type === "percent" && value > 90) err.value = "Percent discounts go up to 90.";
    if (!(Number(d.minSubtotal) >= 0)) err.minSubtotal = "Enter 0 or more.";
    setErrors(err);
    if (Object.keys(err).length) return;
    upsert({
      code, label: d.label.trim(), type: d.type, value: d.type === "free-shipping" ? 0 : value, minSubtotal: Number(d.minSubtotal) || 0,
      maxDiscount: d.type === "percent" && Number(d.maxDiscount) > 0 ? Number(d.maxDiscount) : undefined,
      categories: d.categories.length ? d.categories : undefined, active: d.active,
    });
    onClose();
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field label="Code" value={d.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} error={errors.code} disabled={!!existing} className="uppercase" />
      <SelectField label="Type" options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} value={d.type} onChange={(e) => set({ type: e.target.value as Coupon["type"] })} />
      <Field label="What the shopper sees" className="sm:col-span-2" value={d.label} onChange={(e) => set({ label: e.target.value })} error={errors.label} />
      {d.type !== "free-shipping" && <Field label={d.type === "percent" ? "Percent off" : "Amount off (PKR)"} type="number" min={1} value={d.value} onChange={(e) => set({ value: e.target.value })} error={errors.value} />}
      <Field label="Minimum order (PKR)" type="number" min={0} value={d.minSubtotal} onChange={(e) => set({ minSubtotal: e.target.value })} error={errors.minSubtotal} />
      {d.type === "percent" && <Field label="Largest discount (PKR)" optional type="number" min={0} value={d.maxDiscount} onChange={(e) => set({ maxDiscount: e.target.value })} />}
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-semibold">Only for these categories <span className="font-medium text-ink-soft">(none selected = everything)</span></legend>
        <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
          {categories.map((c) => {
            const on = d.categories.includes(c.id);
            return <button key={c.id} type="button" aria-pressed={on} onClick={() => set({ categories: on ? d.categories.filter((x) => x !== c.id) : [...d.categories, c.id] })} className={cn("h-9 rounded-full px-3.5 text-sm font-bold ring-1 transition-colors", on ? "bg-ink text-bone ring-ink" : "ring-ink/20 hover:ring-ink")}>{c.name}</button>;
          })}
        </div>
      </fieldset>
      <CheckField className="sm:col-span-2" checked={d.active} onChange={(e) => set({ active: e.target.checked })} label="Active" hint="Inactive codes are rejected at the cart." />
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" className="inline-flex h-12 items-center rounded-full bg-ink px-8 font-display font-bold text-bone transition-transform hover:scale-105">{existing ? "Save coupon" : "Create coupon"}</button>
        <SmallButton onClick={onClose} className="!h-12 !px-7">Cancel</SmallButton>
      </div>
    </form>
  );
}

function DemoCoupons() {
  const { categoryById } = useCatalog();
  const coupons = useAdminStore((s) => s.coupons);
  const upsert = useAdminStore((s) => s.upsertCoupon);
  const remove = useAdminStore((s) => s.removeCoupon);
  const [editing, setEditing] = useState<{ draft: Draft; existing?: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  return (
    <AdminPage
      title="Coupons"
      intro="Discount codes shoppers can enter in the cart. Changes apply immediately in this browser."
      actions={<button type="button" onClick={() => setEditing({ draft: blank() })} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 font-display text-sm font-bold text-bone transition-transform hover:scale-105"><Plus className="h-4 w-4" /> New coupon</button>}
    >
      <Card flush>
        <div className={tableWrap}>
          <table className="w-full min-w-[46rem]">
            <caption className="sr-only">Coupons</caption>
            <thead><tr><th className={th}>Code</th><th className={th}>Offer</th><th className={th}>Minimum order</th><th className={th}>Applies to</th><th className={th}>Status</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.code} className={rowCls}>
                  <td className={`${td} font-extrabold tracking-wider`}>{c.code}</td>
                  <td className={td}>{describe(c)}{c.maxDiscount ? <span className="block text-xs text-ink-soft">up to {formatPKR(c.maxDiscount)}</span> : null}<span className="block max-w-[16rem] truncate text-xs text-ink-soft">{c.label}</span></td>
                  <td className={`${td} tabular-nums`}>{c.minSubtotal ? formatPKR(c.minSubtotal) : "None"}</td>
                  <td className={td}>{c.categories?.length ? c.categories.map((id) => categoryById(id)?.name).join(", ") : "Everything"}</td>
                  <td className={td}>
                    <button type="button" role="switch" aria-checked={c.active} aria-label={`${c.code} is ${c.active ? "active" : "inactive"}`} onClick={() => upsert({ ...c, active: !c.active })} className="rounded-full"><Pill tone={c.active ? "good" : "neutral"}>{c.active ? "Active" : "Inactive"}</Pill></button>
                  </td>
                  <td className={`${td} text-right`}>
                    <div className="flex justify-end gap-1.5">
                      <SmallButton onClick={() => setEditing({ draft: toDraft(c), existing: c.code })} aria-label={`Edit ${c.code}`}><Pencil className="h-4 w-4" /> Edit</SmallButton>
                      <SmallButton tone="danger" onClick={() => setDeleting(c.code)} aria-label={`Delete ${c.code}`}><Trash2 className="h-4 w-4" /></SmallButton>
                    </div>
                  </td>
                </tr>
              ))}
              {coupons.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-ink-soft">No coupons yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing?.existing ? `Edit ${editing.existing}` : "New coupon"} wide>
        {editing && <CouponForm key={editing.existing ?? "new"} initial={editing.draft} existing={editing.existing} onClose={() => setEditing(null)} />}
      </Dialog>
      <Dialog open={!!deleting} onClose={() => setDeleting(null)} title={`Delete ${deleting ?? ""}?`}>
        <p className="text-[0.95rem] text-ink-soft">Shoppers will no longer be able to use this code.</p>
        <div className="mt-6 flex gap-3">
          <SmallButton tone="danger" onClick={() => { if (deleting) remove(deleting); setDeleting(null); }}>Delete coupon</SmallButton>
          <SmallButton onClick={() => setDeleting(null)}>Keep it</SmallButton>
        </div>
      </Dialog>
    </AdminPage>
  );
}

/** With Firebase on, coupons live in Firestore and are enforced by the server; otherwise the browser-only demo. */
export function AdminCoupons() {
  return useBackendLive() ? <LiveCoupons /> : <DemoCoupons />;
}
