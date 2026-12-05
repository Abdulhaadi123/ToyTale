"use client";

import { useCallback, useState } from "react";
import { SOCIAL_LABELS } from "@/data/brand";
import { DEFAULT_SETTINGS, SOCIAL_IDS, isSampleBank, type SocialProfiles, type StoreSettings } from "@/data/settings";
import { adminApi, useAdminResource } from "@/lib/admin/liveApi";
import { CheckField, Field, Notice, PrimaryButton } from "@/components/ui/Form";
import { AdminPage, Card, Dialog, SmallButton } from "../ui";
import { LoadGate } from "./LoadGate";

interface FormState {
  name: string;
  email: string;
  whatsappNumber: string;
  hours: string;
  returnWindowDays: string;
  freeShippingThreshold: string;
  standardLabel: string;
  standardEta: string;
  standardFee: string;
  expressOn: boolean;
  expressLabel: string;
  expressEta: string;
  expressFee: string;
  expressCities: string;
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
  social: SocialProfiles;
  policiesReviewed: boolean;
}

function toState(s: StoreSettings): FormState {
  const std = s.delivery.find((d) => d.id === "standard") ?? DEFAULT_SETTINGS.delivery[0];
  const exp = s.delivery.find((d) => d.id === "express");
  const defExp = DEFAULT_SETTINGS.delivery[1];
  return {
    name: s.name, email: s.email, whatsappNumber: s.whatsappNumber, hours: s.hours, returnWindowDays: String(s.returnWindowDays),
    freeShippingThreshold: String(s.freeShippingThreshold),
    standardLabel: std.label, standardEta: std.eta, standardFee: String(std.fee),
    expressOn: !!exp, expressLabel: (exp ?? defExp).label, expressEta: (exp ?? defExp).eta, expressFee: String((exp ?? defExp).fee),
    expressCities: s.expressCities.join(", "),
    bankName: s.bank.bankName, accountTitle: s.bank.accountTitle, accountNumber: s.bank.accountNumber, iban: s.bank.iban,
    social: { ...DEFAULT_SETTINGS.social, ...s.social },
    policiesReviewed: s.policiesReviewed,
  };
}

const whole = (v: string) => /^\d+$/.test(v.trim());

function build(f: FormState, current: StoreSettings): { errors: Record<string, string>; change?: Partial<StoreSettings> } {
  const e: Record<string, string> = {};
  if (f.name.trim().length < 2) e.name = "Enter your shop's name.";
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Enter a valid email address.";
  if (f.whatsappNumber.trim() && !/^\d{10,15}$/.test(f.whatsappNumber.trim())) e.whatsappNumber = "Digits only, with the country code (for example 923001234567).";
  if (f.hours.trim().length < 2) e.hours = "Enter your opening hours.";
  if (!whole(f.returnWindowDays) || Number(f.returnWindowDays) > 90) e.returnWindowDays = "Enter a number of days from 0 to 90.";
  if (!whole(f.freeShippingThreshold)) e.freeShippingThreshold = "Enter a whole number of rupees (0 switches free delivery off).";
  if (!whole(f.standardFee)) e.standardFee = "Enter the fee in whole rupees.";
  if (f.standardLabel.trim().length < 2) e.standardLabel = "Name this delivery option.";
  if (f.standardEta.trim().length < 2) e.standardEta = "Say how long it takes.";
  if (f.expressOn) {
    if (!whole(f.expressFee)) e.expressFee = "Enter the fee in whole rupees.";
    if (f.expressLabel.trim().length < 2) e.expressLabel = "Name this delivery option.";
    if (f.expressEta.trim().length < 2) e.expressEta = "Say how long it takes.";
  }
  if (Object.keys(e).length) return { errors: e };

  const stdOld = current.delivery.find((d) => d.id === "standard");
  const expOld = current.delivery.find((d) => d.id === "express");
  const delivery: StoreSettings["delivery"] = [
    { ...stdOld, id: "standard", label: f.standardLabel.trim(), eta: f.standardEta.trim(), fee: Number(f.standardFee), note: stdOld?.note ?? "Across Pakistan" },
    ...(f.expressOn ? [{ ...expOld, id: "express" as const, label: f.expressLabel.trim(), eta: f.expressEta.trim(), fee: Number(f.expressFee), note: expOld?.note ?? "Major cities only" }] : []),
  ];
  return {
    errors: e,
    change: {
      name: f.name.trim(),
      email: f.email.trim().toLowerCase(),
      whatsappNumber: f.whatsappNumber.trim(),
      hours: f.hours.trim(),
      returnWindowDays: Number(f.returnWindowDays),
      freeShippingThreshold: Number(f.freeShippingThreshold),
      delivery,
      expressCities: f.expressCities.split(",").map((c) => c.trim()).filter(Boolean),
      bank: { bankName: f.bankName.trim(), accountTitle: f.accountTitle.trim(), accountNumber: f.accountNumber.trim(), iban: f.iban.trim() },
      social: Object.fromEntries(SOCIAL_IDS.map((id) => [id, f.social[id].trim()])) as SocialProfiles,
      policiesReviewed: f.policiesReviewed,
    },
  };
}

/** The shop's contact details, delivery prices, return window and bank account: saved to Firestore, live across the whole shop. */
export function LiveSettings() {
  const load = useCallback(() => adminApi.settings(), []);
  const { state, reload } = useAdminResource(load);
  return (
    <LoadGate state={state} reload={reload}>
      {({ settings }) => <SettingsForm initial={settings} />}
    </LoadGate>
  );
}

function SettingsForm({ initial }: { initial: StoreSettings }) {
  const [saved, setSaved] = useState(initial);
  const [f, setF] = useState<FormState>(() => toState(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sample, setSample] = useState(initial.sampleContent);
  const [removing, setRemoving] = useState<"idle" | "confirm" | "busy">("idle");
  const [removed, setRemoved] = useState("");
  const [removeError, setRemoveError] = useState("");
  const set = (patch: Partial<FormState>) => {
    setDone(false);
    setF((x) => ({ ...x, ...patch }));
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setDone(false);
    setFormError("");
    const { errors: found, change } = build(f, saved);
    setErrors(found);
    if (!change) return setFormError("Please fix the highlighted fields and try again.");
    setSaving(true);
    const res = await adminApi.saveSettings(change);
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fields ?? {});
      return setFormError(res.error);
    }
    setSaved(res.data.settings);
    setF(toState(res.data.settings));
    setDone(true);
  };

  const removeSample = async () => {
    setRemoving("busy");
    setRemoveError("");
    const res = await adminApi.removeSampleContent();
    setRemoving("idle");
    if (!res.ok) return setRemoveError(res.error);
    setSample(false);
    setRemoved(res.data.removed.products ? `Done. The made-up ratings were taken off ${res.data.removed.products} toys, and the sample reviews and testimonials are gone.` : "Done. The sample reviews and testimonials are gone.");
  };

  const sampleBank = isSampleBank({ bankName: f.bankName, accountTitle: f.accountTitle, accountNumber: f.accountNumber, iban: f.iban });
  const sampleEmail = f.email.trim().toLowerCase() === DEFAULT_SETTINGS.email;

  return (
    <AdminPage title="Store settings" intro="Your contact details, delivery prices, return window and bank account. Saving changes the whole shop straight away: the footer, cart, checkout, product pages, policies and FAQ.">
      <form onSubmit={submit} noValidate className="grid gap-6">
        {(sampleEmail || sampleBank) && (
          <Notice tone="warning">
            Some details are still the sample ones that come with the site{sampleEmail ? ": the contact email" : ""}{sampleEmail && sampleBank ? " and" : ""}{sampleBank ? `${sampleEmail ? "" : ":"} the bank account` : ""}. Replace them before you take real orders.
            {sampleBank && " Until you do, bank transfer is hidden at checkout."}
          </Notice>
        )}

        <Card title="Shop details">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Shop name" value={f.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} hint="Used in messages, for example the WhatsApp greeting." />
            <Field label="Contact email" type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} error={errors.email} hint="Shown in the footer, contact page and policies." />
            <Field label="WhatsApp number" optional inputMode="numeric" value={f.whatsappNumber} onChange={(e) => set({ whatsappNumber: e.target.value })} error={errors.whatsappNumber} placeholder="923001234567" hint="Digits only, with the country code. Leave empty to hide the WhatsApp buttons." />
            <Field label="Opening hours" value={f.hours} onChange={(e) => set({ hours: e.target.value })} error={errors.hours} placeholder="Mon – Sat, 10am – 6pm PKT" />
          </div>
        </Card>

        <Card title="Delivery and returns">
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Standard delivery name" value={f.standardLabel} onChange={(e) => set({ standardLabel: e.target.value })} error={errors.standardLabel} />
            <Field label="Takes" value={f.standardEta} onChange={(e) => set({ standardEta: e.target.value })} error={errors.standardEta} placeholder="3–5 working days" />
            <Field label="Fee (Rs)" inputMode="numeric" value={f.standardFee} onChange={(e) => set({ standardFee: e.target.value })} error={errors.standardFee} />
            <Field label="Free standard delivery from (Rs)" className="sm:col-span-2" inputMode="numeric" value={f.freeShippingThreshold} onChange={(e) => set({ freeShippingThreshold: e.target.value })} error={errors.freeShippingThreshold} hint="Orders at or above this get free standard delivery. Enter 0 for no free delivery offer." />
            <Field label="Return window (days)" inputMode="numeric" value={f.returnWindowDays} onChange={(e) => set({ returnWindowDays: e.target.value })} error={errors.returnWindowDays} />
          </div>
          <div className="mt-7 border-t border-ink/10 pt-6">
            <CheckField checked={f.expressOn} onChange={(e) => set({ expressOn: e.target.checked })} label="Offer express delivery" hint="A faster, dearer option for the cities you list." />
            {f.expressOn && (
              <div className="mt-5 grid gap-5 sm:grid-cols-3">
                <Field label="Express delivery name" value={f.expressLabel} onChange={(e) => set({ expressLabel: e.target.value })} error={errors.expressLabel} />
                <Field label="Takes" value={f.expressEta} onChange={(e) => set({ expressEta: e.target.value })} error={errors.expressEta} placeholder="1–2 working days" />
                <Field label="Fee (Rs)" inputMode="numeric" value={f.expressFee} onChange={(e) => set({ expressFee: e.target.value })} error={errors.expressFee} />
                <Field label="Cities with express delivery" className="sm:col-span-3" value={f.expressCities} onChange={(e) => set({ expressCities: e.target.value })} hint="Separate the cities with commas." />
              </div>
            )}
          </div>
        </Card>

        <Card title="Social profiles">
          <div className="grid gap-5 sm:grid-cols-2">
            {SOCIAL_IDS.map((id) => (
              <Field
                key={id}
                label={SOCIAL_LABELS[id]}
                optional
                inputMode="url"
                value={f.social[id]}
                onChange={(e) => set({ social: { ...f.social, [id]: e.target.value } })}
                error={errors[`social.${id}`]}
                placeholder={`https://${id}.com/yourshop`}
              />
            ))}
          </div>
          <p className="mt-4 text-sm text-ink-soft">Paste the full address of each page. The ones you fill in appear in the footer and the menu. Leave a box empty to hide that network.</p>
        </Card>

        <Card title="Policy pages">
          <CheckField
            checked={f.policiesReviewed}
            onChange={(e) => set({ policiesReviewed: e.target.checked })}
            label="I have read the shipping, returns, privacy and terms pages and adjusted them to my business"
            hint="Until you tick this, those pages show a small “sample policy” notice to your customers. The pages are written from your settings, but they are standard text, so please have them checked."
          />
        </Card>

        <Card title="Bank transfer">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Bank name" value={f.bankName} onChange={(e) => set({ bankName: e.target.value })} error={errors["bank.bankName"]} />
            <Field label="Account title" value={f.accountTitle} onChange={(e) => set({ accountTitle: e.target.value })} error={errors["bank.accountTitle"]} />
            <Field label="Account number" value={f.accountNumber} onChange={(e) => set({ accountNumber: e.target.value })} error={errors["bank.accountNumber"]} />
            <Field label="IBAN" value={f.iban} onChange={(e) => set({ iban: e.target.value })} error={errors["bank.iban"]} />
          </div>
          <p className="mt-4 text-sm text-ink-soft">Customers who pay by bank transfer see these details on the order page. Double-check them: money goes straight to this account.</p>
        </Card>

        {formError && <Notice tone="error">{formError}</Notice>}
        {done && <Notice tone="success">Saved. The shop is using the new details now.</Notice>}
        <div><PrimaryButton type="submit" busy={saving}>Save settings</PrimaryButton></div>
      </form>

      <div className="mt-6">
        <Card title="Sample content">
          {sample ? (
            <>
              <p className="max-w-[62ch] text-[0.95rem] leading-relaxed text-ink-soft">
                The starter toys come with made-up star ratings, sample reviews and sample testimonials, so the shop looks lived in while you set it up. Remove them before you open to customers. Real reviews from your customers are never touched.
              </p>
              <SmallButton tone="danger" className="mt-5" onClick={() => setRemoving("confirm")}>Remove the sample content</SmallButton>
            </>
          ) : (
            <p className="text-[0.95rem] text-ink-soft">The sample ratings, reviews and testimonials have been removed. Only real customer reviews show in your shop.</p>
          )}
          {removed && <Notice tone="success" className="mt-4">{removed}</Notice>}
          {removeError && <Notice tone="error" className="mt-4">{removeError}</Notice>}
        </Card>
      </div>
      <Dialog open={removing !== "idle"} onClose={() => removing !== "busy" && setRemoving("idle")} title="Remove the sample content?">
        <p className="text-[0.95rem] leading-relaxed text-ink-soft">The starter toys lose their made-up star ratings, and the sample reviews and testimonials disappear from the shop. This can&rsquo;t be undone, but real customer reviews are kept.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <SmallButton tone="danger" disabled={removing === "busy"} onClick={() => void removeSample()}>{removing === "busy" ? "Removing…" : "Yes, remove it"}</SmallButton>
          <SmallButton disabled={removing === "busy"} onClick={() => setRemoving("idle")}>Keep it</SmallButton>
        </div>
      </Dialog>
    </AdminPage>
  );
}
