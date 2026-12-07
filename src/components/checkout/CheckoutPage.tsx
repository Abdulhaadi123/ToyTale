"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Banknote, Landmark, Lock, ShoppingBag, Truck } from "lucide-react";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useSettings } from "@/components/backend/CatalogProvider";
import { bankTransferEnabled } from "@/data/settings";
import { PAYMENT_METHODS, type DeliveryId, type PaymentMethodId } from "@/data/store";
import { CITIES, PROVINCES, isPkMobile, provinceOf } from "@/data/locations";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";
import { useCartPricing } from "@/lib/commerce/live";
import type { Address } from "@/lib/commerce/orders";
import { OrderError, orderService } from "@/lib/services";
import { useHydrated } from "@/hooks/useHydrated";
import { useAccount } from "@/lib/account/useAccount";
import type { Profile } from "@/lib/account/types";
import { useCartStore } from "@/store/useCartStore";
import { BankDetails } from "@/components/orders/OrderParts";
import { ProductThumb } from "@/components/product/ProductThumb";
import { TLink } from "@/components/shell/Transition";
import { CouponForm, TotalsList } from "@/components/cart/CartParts";
import { CheckField, Field, Notice, PrimaryButton, SelectField, TextAreaField } from "@/components/ui/Form";
import { EmptyState, ghostButton, linkButton } from "@/components/ui/EmptyState";

type AddressForm = { fullName: string; phone: string; line1: string; line2: string; city: string; province: string; postalCode: string };
type Errors = Record<string, string>;

const blankAddress = (): AddressForm => ({ fullName: "", phone: "", line1: "", line2: "", city: "", province: "", postalCode: "" });

/** A random value that identifies one checkout attempt (see `requestId` where the order is sent). */
function newRequestId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function validateAddress(a: AddressForm, p: string, needName: boolean): Errors {
  const e: Errors = {};
  if (needName && a.fullName.trim().length < 2) e[`${p}fullName`] = "Please enter a full name.";
  if (needName && !isPkMobile(a.phone)) e[`${p}phone`] = "Enter a Pakistani mobile number, like 0300 1234567.";
  if (a.line1.trim().length < 5) e[`${p}line1`] = "Please enter the house number and street.";
  if (!a.city.trim()) e[`${p}city`] = "Please choose or type your city.";
  if (!a.province) e[`${p}province`] = "Please choose a province.";
  if (a.postalCode.trim() && !/^\d{4,5}$/.test(a.postalCode.trim())) e[`${p}postalCode`] = "Postal codes are 5 digits.";
  return e;
}

function AddressFields({
  prefix,
  value,
  onChange,
  errors,
  withContact,
}: {
  prefix: string;
  value: AddressForm;
  onChange: (next: AddressForm) => void;
  errors: Errors;
  withContact: boolean;
}) {
  const set = (patch: Partial<AddressForm>) => onChange({ ...value, ...patch });
  const listId = `${prefix}cities`;
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {withContact && (
        <>
          <Field label="Full name" name={`${prefix}name`} autoComplete="name" value={value.fullName} onChange={(e) => set({ fullName: e.target.value })} error={errors[`${prefix}fullName`]} id={`${prefix}fullName`} />
          <Field label="Mobile number" name={`${prefix}tel`} type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" value={value.phone} onChange={(e) => set({ phone: e.target.value })} error={errors[`${prefix}phone`]} id={`${prefix}phone`} />
        </>
      )}
      <Field label="House, street and area" className="sm:col-span-2" name={`${prefix}line1`} autoComplete="address-line1" value={value.line1} onChange={(e) => set({ line1: e.target.value })} error={errors[`${prefix}line1`]} id={`${prefix}line1`} />
      <Field label="Apartment, landmark" optional className="sm:col-span-2" name={`${prefix}line2`} autoComplete="address-line2" value={value.line2} onChange={(e) => set({ line2: e.target.value })} id={`${prefix}line2`} />
      <div>
        <Field
          label="City"
          name={`${prefix}city`}
          autoComplete="address-level2"
          list={listId}
          value={value.city}
          onChange={(e) => {
            const city = e.target.value;
            const known = provinceOf(city);
            set({ city, province: known ?? value.province });
          }}
          error={errors[`${prefix}city`]}
          id={`${prefix}city`}
        />
        <datalist id={listId}>
          {CITIES.map((c) => (
            <option key={c.name} value={c.name} />
          ))}
        </datalist>
      </div>
      <SelectField label="Province" name={`${prefix}province`} autoComplete="address-level1" placeholder="Choose a province" options={PROVINCES} value={value.province} onChange={(e) => set({ province: e.target.value })} error={errors[`${prefix}province`]} id={`${prefix}province`} />
      <Field label="Postal code" optional name={`${prefix}postal`} autoComplete="postal-code" inputMode="numeric" value={value.postalCode} onChange={(e) => set({ postalCode: e.target.value })} error={errors[`${prefix}postalCode`]} id={`${prefix}postalCode`} className="sm:max-w-48" />
    </div>
  );
}

function Step({ n, title, children, aside }: { n: number; title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8" aria-labelledby={`step-${n}`}>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 id={`step-${n}`} className="flex items-center gap-3.5 font-display text-[1.3rem] font-extrabold">
          <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-ink text-sm text-bone">
            {n}
          </span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function OptionCard({ checked, disabled, children, ...input }: { checked: boolean; disabled?: boolean; children: ReactNode } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "children">) {
  return (
    <label className={cn("relative flex cursor-pointer items-start gap-4 rounded-[1.4rem] p-5 ring-2 transition-all", checked ? "bg-paper ring-ink" : "bg-bone ring-ink/12 hover:ring-ink/40", disabled && "cursor-not-allowed opacity-50 hover:ring-ink/12", "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-clay")}>
      <input type="radio" checked={checked} disabled={disabled} className="peer sr-only" {...input} />
      <span aria-hidden="true" className={cn("mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full ring-2", checked ? "ring-ink" : "ring-ink/30")}>
        <span className={cn("h-2.5 w-2.5 rounded-full bg-ink transition-transform", checked ? "scale-100" : "scale-0")} />
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  );
}

function collectErrors(v: { contact: { name: string; email: string; phone: string }; ship: AddressForm; billingSame: boolean; bill: AddressForm; agree: boolean }): Errors {
  const next: Errors = {};
  if (v.contact.name.trim().length < 2) next.cname = "Please enter your name.";
  if (!/^\S+@\S+\.\S+$/.test(v.contact.email.trim())) next.cemail = "Please enter a valid email, we use it to find your order.";
  if (!isPkMobile(v.contact.phone)) next.cphone = "Enter a Pakistani mobile number, like 0300 1234567.";
  Object.assign(next, validateAddress(v.ship, "s_", true));
  if (!v.billingSame) Object.assign(next, validateAddress(v.bill, "b_", true));
  if (!v.agree) next.agree = "Please agree to the terms to place your order.";
  return next;
}

const toAddress = (a: AddressForm): Address => ({
  fullName: a.fullName.trim(), phone: a.phone.trim(), line1: a.line1.trim(), line2: a.line2.trim() || undefined,
  city: a.city.trim(), province: a.province, postalCode: a.postalCode.trim() || undefined,
});

function CheckoutForm({ profile }: { profile: Profile | null }) {
  const router = useRouter();
  const settings = useSettings();
  const live = useBackendLive();
  const methods = PAYMENT_METHODS.filter((m) => m.id !== "bank-transfer" || bankTransferEnabled(settings, live));
  const formRef = useRef<HTMLFormElement>(null);
  const defaultAddress = profile?.addresses.find((a) => a.isDefault) ?? profile?.addresses[0];
  const delivery = useCartStore((s) => s.delivery);
  const setDelivery = useCartStore((s) => s.setDelivery);

  const [contact, setContact] = useState({ name: profile?.name ?? "", email: profile?.email ?? "", phone: profile?.phone ?? "" });
  const [ship, setShip] = useState<AddressForm>(
    defaultAddress
      ? { fullName: defaultAddress.fullName, phone: defaultAddress.phone, line1: defaultAddress.line1, line2: defaultAddress.line2 ?? "", city: defaultAddress.city, province: defaultAddress.province, postalCode: defaultAddress.postalCode ?? "" }
      : { ...blankAddress(), fullName: profile?.name ?? "", phone: profile?.phone ?? "" }
  );
  const [billingSame, setBillingSame] = useState(true);
  const [bill, setBill] = useState<AddressForm>(blankAddress());
  const [payment, setPayment] = useState<PaymentMethodId>("cod");
  const [notes, setNotes] = useState("");
  const [agree, setAgree] = useState(false);
  // after the first attempt, errors are re-checked on every change so they disappear as soon as a field is fixed
  const [submitted, setSubmitted] = useState(false);
  const errors = useMemo<Errors>(
    () => (submitted ? collectErrors({ contact, ship, billingSame, bill, agree }) : {}),
    [submitted, contact, ship, billingSame, bill, agree]
  );
  const [submitError, setSubmitError] = useState("");
  const [placing, setPlacing] = useState(false);
  const [done, setDone] = useState(false);
  const [savedId, setSavedId] = useState<string>(defaultAddress?.id ?? "new");
  // one random value per checkout: if the same order is sent twice (a double click, a retry) the server places it once
  const [requestId] = useState(newRequestId);

  const totals = useCartPricing({ city: ship.city.trim() || undefined });
  const expressOk = totals.expressAvailable;
  const effectiveDelivery: DeliveryId = delivery === "express" && expressOk ? "express" : "standard";
  const empty = useMemo(() => totals.ready && totals.lines.length === 0, [totals.ready, totals.lines.length]);

  const pickSaved = (id: string) => {
    setSavedId(id);
    const a = profile?.addresses.find((x) => x.id === id);
    if (a) setShip({ fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2 ?? "", city: a.city, province: a.province, postalCode: a.postalCode ?? "" });
    else setShip({ ...blankAddress(), fullName: contact.name, phone: contact.phone });
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (placing) return;
    const next = collectErrors({ contact, ship, billingSame, bill, agree });
    setSubmitted(true);
    setSubmitError("");
    if (Object.keys(next).length) {
      requestAnimationFrame(() => {
        const el = formRef.current?.querySelector<HTMLElement>("[aria-invalid='true'], #agree-terms[aria-invalid='true']");
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        el?.focus({ preventScroll: true });
      });
      return;
    }
    setPlacing(true);
    try {
      const order = await orderService.place({
        requestId,
        expectedTotal: live ? totals.total : undefined,
        customer: { name: contact.name.trim(), email: contact.email.trim(), phone: contact.phone.trim() },
        shipping: toAddress(ship),
        billing: toAddress(billingSame ? ship : bill),
        billingSameAsShipping: billingSame,
        paymentMethod: payment,
        delivery: effectiveDelivery,
        notes: notes.trim() || undefined,
      });
      setDone(true);
      router.push(`/order-confirmation?order=${order.id}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setPlacing(false);
      if (err instanceof OrderError) {
        // stock, prices or the coupon moved since the page was loaded: take the new numbers from the server and drop a coupon that no longer works
        if (err.code === "coupon-invalid") useCartStore.getState().removeCoupon();
        if (err.status === 409 || err.code === "coupon-invalid") router.refresh();
      }
    }
  };

  if (done) {
    return (
      <div className="grid min-h-[50vh] place-items-center" role="status">
        <p className="font-display text-xl font-bold">Your order is placed. Taking you to the confirmation…</p>
      </div>
    );
  }

  if (!totals.ready) {
    return <div className="h-96 animate-pulse rounded-[2rem] bg-ink/6" aria-busy="true" />;
  }

  if (empty) {
    return (
      <EmptyState icon={<ShoppingBag />} title="There is nothing to check out" text="Your cart is empty. Add a toy and come back, your details are quick to fill in.">
        <TLink href="/shop" className={linkButton}>
          Browse the shop <ArrowRight className="h-4 w-4" />
        </TLink>
        <TLink href="/track-order" className={ghostButton}>
          Track an order
        </TLink>
      </EmptyState>
    );
  }

  const stockProblem = totals.lines.find((l) => l.quantity > l.available || l.available <= 0);

  return (
    <form id="checkout-form" ref={formRef} onSubmit={submit} noValidate className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:gap-12">
      <div className="min-w-0 space-y-6">
        {!profile && (
          <Notice tone="info">
            Have an account?{" "}
            <TLink href="/login?next=/checkout" className="font-bold underline underline-offset-4">
              Log in
            </TLink>{" "}
            to fill in your saved details. You can also check out as a guest.
          </Notice>
        )}

        <Step n={1} title="Contact details">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" name="name" autoComplete="name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} error={errors.cname} id="cname" />
            <Field label="Mobile number" name="tel" type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} error={errors.cphone} id="cphone" hint="The courier will call this number." />
            <Field label="Email" className="sm:col-span-2" name="email" type="email" autoComplete="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} error={errors.cemail} id="cemail" hint="Use this with your order number to track the order." />
          </div>
        </Step>

        <Step n={2} title="Shipping address">
          {profile && profile.addresses.length > 0 && (
            <fieldset className="mb-6">
              <legend className="mb-3 text-sm font-semibold">Your saved addresses</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {profile.addresses.map((a) => (
                  <OptionCard key={a.id} name="saved-address" checked={savedId === a.id} onChange={() => pickSaved(a.id)}>
                    <span className="block font-display font-bold">{a.label}</span>
                    <span className="mt-1 block text-sm text-ink-soft">
                      {a.line1}, {a.city}
                    </span>
                  </OptionCard>
                ))}
                <OptionCard name="saved-address" checked={savedId === "new"} onChange={() => pickSaved("new")}>
                  <span className="block font-display font-bold">A new address</span>
                  <span className="mt-1 block text-sm text-ink-soft">Enter it below</span>
                </OptionCard>
              </div>
            </fieldset>
          )}
          <AddressFields prefix="s_" value={ship} onChange={setShip} errors={errors} withContact />
          <div className="mt-6 border-t border-ink/10 pt-6">
            <CheckField checked={billingSame} onChange={(e) => setBillingSame(e.target.checked)} label="Billing address is the same as the shipping address" />
            {!billingSame && (
              <div className="mt-6">
                <h3 className="mb-4 font-display text-lg font-bold">Billing address</h3>
                <AddressFields prefix="b_" value={bill} onChange={setBill} errors={errors} withContact />
              </div>
            )}
          </div>
        </Step>

        <Step n={3} title="Delivery">
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Delivery option">
            {settings.delivery.map((o) => {
              const unavailable = o.id === "express" && !expressOk;
              const free = o.id === "standard" && o.freeOver !== undefined && totals.subtotal - totals.couponDiscount >= o.freeOver;
              const fee = o.id === "standard" && (free || totals.coupon?.type === "free-shipping") ? "Free" : formatPKR(o.fee);
              return (
                <OptionCard key={o.id} name="delivery" checked={effectiveDelivery === o.id} disabled={unavailable} onChange={() => setDelivery(o.id)}>
                  <span className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5 font-display font-bold">
                      <Truck className="h-5 w-5 text-sage-deep" /> {o.label}
                    </span>
                    <span className="font-display font-extrabold">{fee}</span>
                  </span>
                  <span className="mt-1.5 block text-sm text-ink-soft">
                    {o.eta}
                    {o.id === "standard" && settings.freeShippingThreshold > 0 && ` · free over ${formatPKR(settings.freeShippingThreshold)}`}
                  </span>
                  {unavailable && <span className="mt-1.5 block text-xs font-semibold text-clay-deep">Express covers {settings.expressCities.join(", ")}.</span>}
                </OptionCard>
              );
            })}
          </div>
        </Step>

        <Step n={4} title="Payment method">
          <div className="grid gap-3" role="radiogroup" aria-label="Payment method">
            {methods.map((m) => (
              <OptionCard key={m.id} name="payment" checked={payment === m.id} onChange={() => setPayment(m.id)}>
                <span className="flex items-center gap-2.5 font-display font-bold">
                  {m.id === "cod" ? <Banknote className="h-5 w-5 text-sage-deep" /> : <Landmark className="h-5 w-5 text-sage-deep" />} {m.label}
                </span>
                <span className="mt-1.5 block text-sm text-ink-soft">{m.blurb}</span>
                {payment === m.id && <span className="mt-2 block text-sm leading-relaxed text-ink/80">{m.detail}</span>}
              </OptionCard>
            ))}
          </div>
          {payment === "bank-transfer" && <BankDetails className="mt-5" amount={totals.total} />}
          <p className="mt-5 text-sm text-ink-soft">No card payments and no payment gateway: this store takes cash on delivery{bankTransferEnabled(settings, live) ? " or bank transfer" : ""} only.</p>
        </Step>

        <Step n={5} title="Anything else?">
          <TextAreaField label="Order notes" optional value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} placeholder="Delivery instructions, a landmark, the best time to call…" />
        </Step>

        <div>
          <CheckField
            id="agree-terms"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
            aria-invalid={!!errors.agree || undefined}
            label={
              <>
                I agree to the{" "}
                <TLink href="/terms" className="font-bold underline underline-offset-4">
                  terms
                </TLink>{" "}
                and the{" "}
                <TLink href="/returns" className="font-bold underline underline-offset-4">
                  returns policy
                </TLink>
                .
              </>
            }
          />
          {errors.agree && <p className="mt-2 text-sm font-semibold text-clay-deep" role="alert">{errors.agree}</p>}
        </div>

        {submitError && <Notice tone="error">{submitError}</Notice>}
        {stockProblem && <Notice tone="warning">{stockProblem.product.name} is no longer available in the quantity in your cart. Please <TLink href="/cart" className="font-bold underline underline-offset-4">update your cart</TLink>.</Notice>}

        <div className="lg:hidden">
          <PrimaryButton type="submit" busy={placing} disabled={!!stockProblem} className="w-full bg-mustard text-ink">
            <Lock className="h-4 w-4" /> Place order · {formatPKR(totals.total)}
          </PrimaryButton>
        </div>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-[calc(var(--chrome-offset)+0.75rem)]" aria-label="Order summary">
        <div className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8">
          <div className="flex items-baseline justify-between">
            <h2 className="display-sm">Your order</h2>
            <TLink href="/cart" className="text-sm font-semibold underline underline-offset-4">
              Edit cart
            </TLink>
          </div>
          <ul className="mt-6 divide-y divide-ink/10">
            {totals.lines.map((l) => (
              <li key={l.key} className="flex items-center gap-4 py-3.5 first:pt-0">
                <span className="relative block w-14 shrink-0">
                  <span className="block overflow-hidden rounded-xl">
                    <ProductThumb product={l.product} palette={l.product.variants?.options.find((o) => o.id === l.variantId)?.palette} sizes="56px" />
                  </span>
                  <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[0.7rem] font-extrabold text-bone">{l.quantity}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-sm font-bold">{l.product.name}</span>
                  {l.variantLabel && <span className="block text-xs text-ink-soft">{l.variantLabel}</span>}
                </span>
                <span className="font-display text-sm font-extrabold">{formatPKR(l.total)}</span>
              </li>
            ))}
          </ul>
          <CouponForm totals={totals} className="mt-6" />
          <TotalsList totals={{ ...totals }} className="mt-6" />
          <PrimaryButton type="submit" form="checkout-form" busy={placing} disabled={!!stockProblem} className="mt-6 hidden w-full bg-mustard text-ink shadow-[0_5px_0_0_#b07d1c] lg:inline-flex">
            <Lock className="h-4 w-4" /> Place order
          </PrimaryButton>
          <p className="mt-4 text-xs leading-relaxed text-ink-soft">
            {live ? `Your order goes straight to us. You pay when it arrives (cash on delivery)${bankTransferEnabled(settings, live) ? " or by bank transfer" : ""}. No card is charged here.` : "Demo store: placing an order saves it in this browser so you can try order history, tracking and the admin. Nothing is sent to a shop and no money moves."}
          </p>
        </div>
      </aside>
    </form>
  );
}

export function CheckoutPage() {
  const hydrated = useHydrated();
  const { profile, ready } = useAccount();
  if (!hydrated || !ready) return <div className="h-96 animate-pulse rounded-[2rem] bg-ink/6" aria-busy="true" />;
  return <CheckoutForm key={profile?.id ?? "guest"} profile={profile} />;
}
