"use client";

import { useCallback, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCatalog } from "@/components/backend/CatalogProvider";
import type { Coupon } from "@/data/coupons";
import { adminApi, useAdminResource, type CouponForm, type CouponRow } from "@/lib/admin/liveApi";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";
import { CheckField, Field, Notice, SelectField } from "@/components/ui/Form";
import { AdminPage, Card, Dialog, Pill, SmallButton, rowCls, tableWrap, td, th } from "../ui";
import { LoadGate } from "./LoadGate";

const TYPE_LABEL: Record<Coupon["type"], string> = { percent: "Percent off", fixed: "Rs off", "free-shipping": "Free delivery" };
const describe = (c: Coupon) => (c.type === "percent" ? `${c.value}% off` : c.type === "fixed" ? `${formatPKR(c.value)} off` : "Free standard delivery");
const today = () => new Date().toISOString().slice(0, 10);

interface Draft {
  code: string;
  label: string;
  type: Coupon["type"];
  value: string;
  minSubtotal: string;
  maxDiscount: string;
  categories: string[];
  active: boolean;
  usageLimit: string;
  expiresAt: string;
}
const blank = (): Draft => ({ code: "", label: "", type: "percent", value: "10", minSubtotal: "0", maxDiscount: "", categories: [], active: true, usageLimit: "", expiresAt: "" });
const toDraft = (c: CouponRow): Draft => ({
  code: c.code, label: c.label, type: c.type, value: String(c.value), minSubtotal: String(c.minSubtotal), maxDiscount: c.maxDiscount ? String(c.maxDiscount) : "",
  categories: c.categories ?? [], active: c.active, usageLimit: c.usageLimit ? String(c.usageLimit) : "", expiresAt: c.expiresAt ?? "",
});

const whole = (s: string) => /^\d+$/.test(s.trim());

function Form({ initial, existing, onClose, onSaved }: { initial: Draft; existing?: string; onClose: () => void; onSaved: (c: CouponRow, created: boolean) => void }) {
  const { categories } = useCatalog();
  const [d, setD] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    const code = d.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,24}$/.test(code)) err.code = "Use 3 to 24 letters, numbers, dashes or underscores.";
    if (d.label.trim().length < 3) err.label = "Describe the offer in a few words.";
    if (d.type !== "free-shipping") {
      if (!whole(d.value) || Number(d.value) < 1) err.value = "Enter a whole number above zero.";
      else if (d.type === "percent" && Number(d.value) > 100) err.value = "A percentage can't be more than 100.";
    }
    if (!whole(d.minSubtotal)) err.minSubtotal = "Enter 0 or more.";
    if (d.maxDiscount.trim() && (!whole(d.maxDiscount) || Number(d.maxDiscount) < 1)) err.maxDiscount = "Enter a whole number, or leave it empty.";
    if (d.usageLimit.trim() && (!whole(d.usageLimit) || Number(d.usageLimit) < 1)) err.usageLimit = "Enter a whole number, or leave it empty.";
    if (d.expiresAt.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(d.expiresAt.trim())) err.expiresAt = "Pick a date.";
    setErrors(err);
    setFormError("");
    if (Object.keys(err).length) return;

    const body: CouponForm = {
      code,
      label: d.label.trim(),
      type: d.type,
      value: d.type === "free-shipping" ? 0 : Number(d.value),
      minSubtotal: Number(d.minSubtotal),
      maxDiscount: d.type === "percent" && d.maxDiscount.trim() ? Number(d.maxDiscount) : null,
      categories: d.categories.length ? d.categories : null,
      active: d.active,
      usageLimit: d.usageLimit.trim() ? Number(d.usageLimit) : null,
      expiresAt: d.expiresAt.trim() || null,
    };
    setSaving(true);
    const res = existing ? await adminApi.updateCoupon(existing, (({ code: _c, ...rest }) => (void _c, rest))(body)) : await adminApi.createCoupon(body);
    setSaving(false);
    if (res.ok) return onSaved(res.data.coupon, !existing);
    setErrors(res.fields ?? {});
    setFormError(res.error);
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field label="Code" value={d.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} error={errors.code} disabled={!!existing} className="uppercase" hint="Shoppers type this in the cart." />
      <SelectField label="Type" options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} value={d.type} onChange={(e) => set({ type: e.target.value as Coupon["type"] })} />
      <Field label="What the shopper sees" className="sm:col-span-2" value={d.label} onChange={(e) => set({ label: e.target.value })} error={errors.label} />
      {d.type !== "free-shipping" && <Field label={d.type === "percent" ? "Percent off" : "Amount off (Rs)"} inputMode="numeric" value={d.value} onChange={(e) => set({ value: e.target.value })} error={errors.value} />}
      <Field label="Minimum order (Rs)" inputMode="numeric" value={d.minSubtotal} onChange={(e) => set({ minSubtotal: e.target.value })} error={errors.minSubtotal} />
      {d.type === "percent" && <Field label="Largest discount (Rs)" optional inputMode="numeric" value={d.maxDiscount} onChange={(e) => set({ maxDiscount: e.target.value })} error={errors.maxDiscount} />}
      <Field label="Can be used (times in total)" optional inputMode="numeric" value={d.usageLimit} onChange={(e) => set({ usageLimit: e.target.value })} error={errors.usageLimit} hint="Leave empty for unlimited." />
      <Field label="Last day it works" optional type="date" min={today()} value={d.expiresAt} onChange={(e) => set({ expiresAt: e.target.value })} error={errors.expiresAt} hint="Leave empty for no end date." />
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-semibold">Only for these categories <span className="font-medium text-ink-soft">(none selected = everything)</span></legend>
        <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
          {categories.map((c) => {
            const on = d.categories.includes(c.id);
            return (
              <button key={c.id} type="button" aria-pressed={on} onClick={() => set({ categories: on ? d.categories.filter((x) => x !== c.id) : [...d.categories, c.id] })} className={cn("h-9 rounded-full px-3.5 text-sm font-bold ring-1 transition-colors", on ? "bg-ink text-bone ring-ink" : "ring-ink/20 hover:ring-ink")}>
                {c.name}
              </button>
            );
          })}
        </div>
      </fieldset>
      <CheckField className="sm:col-span-2" checked={d.active} onChange={(e) => set({ active: e.target.checked })} label="Active" hint="Inactive codes are refused at the cart." />
      {formError && <Notice tone="error" className="sm:col-span-2">{formError}</Notice>}
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" disabled={saving} className="inline-flex h-12 items-center rounded-full bg-ink px-8 font-display font-bold text-bone transition-transform hover:scale-105 disabled:opacity-55 disabled:hover:scale-100">{saving ? "Saving…" : existing ? "Save coupon" : "Create coupon"}</button>
        <SmallButton onClick={onClose} className="!h-12 !px-7">Cancel</SmallButton>
      </div>
    </form>
  );
}

/** Coupons once Firebase is on: stored in Firestore, checked by the server every time an order is placed. */
export function LiveCoupons() {
  const { categoryById } = useCatalog();
  const load = useCallback(() => adminApi.coupons(), []);
  const { state, reload, mutate } = useAdminResource(load);
  const [editing, setEditing] = useState<{ draft: Draft; existing?: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const replace = (c: CouponRow) => mutate((d) => ({ coupons: d.coupons.some((x) => x.code === c.code) ? d.coupons.map((x) => (x.code === c.code ? c : x)) : [c, ...d.coupons] }));

  const toggle = async (c: CouponRow) => {
    const res = await adminApi.updateCoupon(c.code, { active: !c.active });
    if (res.ok) replace(res.data.coupon);
    else setMessage({ tone: "error", text: res.error });
  };
  const remove = async () => {
    const code = deleting;
    if (!code) return;
    setDeleting(null);
    const res = await adminApi.removeCoupon(code);
    if (res.ok) {
      mutate((d) => ({ coupons: d.coupons.filter((x) => x.code !== code) }));
      setMessage({ tone: "success", text: `${code} was deleted.` });
    } else setMessage({ tone: "error", text: res.error });
  };

  return (
    <LoadGate state={state} reload={reload}>
      {({ coupons }) => (
        <AdminPage
          title="Coupons"
          intro="Discount codes shoppers can enter in the cart. Every code is checked again by the server when the order is placed, so it can't be faked."
          actions={<button type="button" onClick={() => setEditing({ draft: blank() })} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 font-display text-sm font-bold text-bone transition-transform hover:scale-105"><Plus className="h-4 w-4" /> New coupon</button>}
        >
          {message && (
            <Notice tone={message.tone === "success" ? "success" : "error"} className="mb-5">
              <span className="flex items-start justify-between gap-4">
                <span>{message.text}</span>
                <button type="button" onClick={() => setMessage(null)} className="shrink-0 text-sm font-bold underline underline-offset-4">Dismiss</button>
              </span>
            </Notice>
          )}
          <Card flush>
            <div className={tableWrap}>
              <table className="w-full min-w-[52rem]">
                <caption className="sr-only">Coupons</caption>
                <thead><tr><th className={th}>Code</th><th className={th}>Offer</th><th className={th}>Minimum order</th><th className={th}>Applies to</th><th className={th}>Used</th><th className={th}>Status</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {coupons.map((c) => {
                    const ended = !!c.expiresAt && c.expiresAt < today();
                    const usedUp = c.usageLimit !== undefined && c.usageCount >= c.usageLimit;
                    return (
                      <tr key={c.code} className={rowCls}>
                        <td className={`${td} font-extrabold tracking-wider`}>{c.code}</td>
                        <td className={td}>{describe(c)}{c.maxDiscount ? <span className="block text-xs text-ink-soft">up to {formatPKR(c.maxDiscount)}</span> : null}<span className="block max-w-[16rem] truncate text-xs text-ink-soft">{c.label}</span></td>
                        <td className={`${td} tabular-nums`}>{c.minSubtotal ? formatPKR(c.minSubtotal) : "None"}</td>
                        <td className={td}>{c.categories?.length ? c.categories.map((id) => categoryById(id)?.name).join(", ") : "Everything"}</td>
                        <td className={`${td} tabular-nums`}>{c.usageCount}{c.usageLimit ? ` of ${c.usageLimit}` : ""}{c.expiresAt && <span className="block text-xs text-ink-soft">{ended ? "ended" : "until"} {c.expiresAt}</span>}</td>
                        <td className={td}>
                          <button type="button" role="switch" aria-checked={c.active} aria-label={`${c.code} is ${c.active ? "active" : "inactive"}`} onClick={() => void toggle(c)} className="rounded-full">
                            <Pill tone={!c.active || ended || usedUp ? "neutral" : "good"}>{!c.active ? "Inactive" : ended ? "Ended" : usedUp ? "Used up" : "Active"}</Pill>
                          </button>
                        </td>
                        <td className={`${td} text-right`}>
                          <div className="flex justify-end gap-1.5">
                            <SmallButton onClick={() => setEditing({ draft: toDraft(c), existing: c.code })} aria-label={`Edit ${c.code}`}><Pencil className="h-4 w-4" /> Edit</SmallButton>
                            <SmallButton tone="danger" onClick={() => setDeleting(c.code)} aria-label={`Delete ${c.code}`}><Trash2 className="h-4 w-4" /></SmallButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {coupons.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-ink-soft">No coupons yet. Import the starter toys on the Products page to add four sample codes, or create your own.</td></tr>}
                </tbody>
              </table>
            </div>
          </Card>
          <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing?.existing ? `Edit ${editing.existing}` : "New coupon"} wide>
            {editing && (
              <Form
                key={editing.existing ?? "new"}
                initial={editing.draft}
                existing={editing.existing}
                onClose={() => setEditing(null)}
                onSaved={(c, created) => {
                  replace(c);
                  setEditing(null);
                  setMessage({ tone: "success", text: created ? `${c.code} was created.` : `${c.code} was saved.` });
                }}
              />
            )}
          </Dialog>
          <Dialog open={!!deleting} onClose={() => setDeleting(null)} title={`Delete ${deleting ?? ""}?`}>
            <p className="text-[0.95rem] text-ink-soft">Shoppers will no longer be able to use this code. Orders that already used it keep their discount.</p>
            <div className="mt-6 flex gap-3">
              <SmallButton tone="danger" onClick={() => void remove()}>Delete coupon</SmallButton>
              <SmallButton onClick={() => setDeleting(null)}>Keep it</SmallButton>
            </div>
          </Dialog>
        </AdminPage>
      )}
    </LoadGate>
  );
}
