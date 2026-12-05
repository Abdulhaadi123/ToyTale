"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Heart, MapPin, Package, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { CITIES, PROVINCES, isPkMobile, provinceOf } from "@/data/locations";
import { cn } from "@/lib/cn";
import { formatDate, formatPKR } from "@/lib/format";
import { useLiveProducts } from "@/lib/commerce/live";
import { useAccount } from "@/lib/account/useAccount";
import type { Profile, SavedAddress } from "@/lib/account/types";
import { useCustomerOrders } from "@/lib/commerce/useOrders";
import { useRecentStore, useWishlistStore } from "@/store/useShopperStore";
import { OrderDetail } from "@/components/orders/OrderDetail";
import { PaymentBadge, StatusBadge } from "@/components/orders/OrderParts";
import { ProductRail } from "@/components/product/ProductRail";
import { TLink } from "@/components/shell/Transition";
import { CheckField, Field, Notice, PrimaryButton, SelectField } from "@/components/ui/Form";
import { EmptyState, ghostButton, linkButton } from "@/components/ui/EmptyState";
import type { Order } from "@/lib/commerce/orders";

/** A grey block while a signed-in customer's orders are being fetched. */
function OrdersLoading() {
  return <div className="h-48 animate-pulse rounded-[2rem] bg-ink/6" role="status" aria-label="Loading your orders" />;
}

function OrderRow({ order }: { order: Order }) {
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <li>
      <TLink href={`/account/orders/${order.id}`} className="group flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[1.5rem] bg-bone p-5 shadow-paper ring-1 ring-ink/5 transition-all hover:-translate-y-0.5 hover:shadow-lift">
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-extrabold">{order.number}</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            {formatDate(order.createdAt)} · {count} {count === 1 ? "item" : "items"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <PaymentBadge status={order.paymentStatus} />
        </div>
        <p className="font-display text-lg font-extrabold">{formatPKR(order.total)}</p>
        <ArrowRight className="h-5 w-5 text-ink-soft transition-transform group-hover:translate-x-1" />
      </TLink>
    </li>
  );
}

function VerifyEmailBanner() {
  const { live, session, actions } = useAccount();
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  if (!live || !session || session.emailVerified) return null;
  return (
    <Notice tone="warning">
      <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span>
          <strong>Please verify your email.</strong> We sent a link to {session.email}. It confirms the address is yours.
        </span>
        <button
          type="button"
          disabled={state === "busy" || state === "sent"}
          onClick={async () => {
            setState("busy");
            const res = await actions.resendVerification();
            setState(res.ok ? "sent" : "error");
          }}
          className="font-display font-bold underline underline-offset-4 disabled:no-underline disabled:opacity-60"
        >
          {state === "sent" ? "Link sent. Check your inbox" : state === "busy" ? "Sending…" : state === "error" ? "Try again" : "Send the link again"}
        </button>
      </span>
    </Notice>
  );
}

export function AccountOverview({ profile }: { profile: Profile }) {
  const feed = useCustomerOrders(profile.email);
  const orders = feed.orders;
  const wishlist = useWishlistStore((s) => s.ids.length);
  const recentIds = useRecentStore((s) => s.ids);
  const recent = useLiveProducts(recentIds).slice(0, 8);
  const active = orders.filter((o) => o.status !== "delivered" && o.status !== "cancelled").length;
  const stats = [
    { label: "Orders", value: orders.length, href: "/account/orders", icon: Package },
    { label: "In progress", value: active, href: "/account/orders", icon: Package },
    { label: "Wishlist", value: wishlist, href: "/wishlist", icon: Heart },
    { label: "Addresses", value: profile.addresses.length, href: "/account/addresses", icon: MapPin },
  ];
  return (
    <div className="space-y-10">
      <VerifyEmailBanner />
      <div>
        <h1 className="display-md">Hello, {profile.name.split(" ")[0]}</h1>
        <p className="mt-2 text-ink-soft">Here is what is happening with your account.</p>
      </div>
      <ul className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label}>
            <TLink href={s.href} className="block rounded-[1.5rem] bg-bone p-5 shadow-paper ring-1 ring-ink/5 transition-all hover:-translate-y-0.5 hover:shadow-lift">
              <s.icon className="h-5 w-5 text-clay" />
              <p className="mt-4 font-display text-[2rem] font-extrabold leading-none">{s.value}</p>
              <p className="mt-1.5 text-sm text-ink-soft">{s.label}</p>
            </TLink>
          </li>
        ))}
      </ul>
      <section aria-labelledby="recent-orders">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 id="recent-orders" className="display-sm">Recent orders</h2>
          {orders.length > 0 && (
            <TLink href="/account/orders" className="text-sm font-bold underline underline-offset-4">
              See all
            </TLink>
          )}
        </div>
        {!feed.ready ? (
          <OrdersLoading />
        ) : orders.length ? (
          <ul className="space-y-3">{orders.slice(0, 3).map((o) => <OrderRow key={o.id} order={o} />)}</ul>
        ) : (
          <EmptyState icon={<Package />} title="No orders yet" text="When you place an order with this email it will appear here, with live tracking." className="max-w-none">
            <TLink href="/shop" className={linkButton}>Start shopping</TLink>
          </EmptyState>
        )}
      </section>
      {recent.length > 0 && (
        <section aria-labelledby="recent-viewed">
          <h2 id="recent-viewed" className="display-sm mb-5">Recently viewed</h2>
          <ProductRail products={recent} label="Recently viewed products" />
        </section>
      )}
    </div>
  );
}

const FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "In progress" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
] as const;

export function AccountOrders({ profile }: { profile: Profile }) {
  const feed = useCustomerOrders(profile.email);
  const orders = feed.orders;
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const shown = orders.filter((o) => (filter === "all" ? true : filter === "active" ? o.status !== "delivered" && o.status !== "cancelled" : o.status === filter));
  return (
    <div>
      <h1 className="display-md">Your orders</h1>
      <div className="mb-8 mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter orders">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)} className={cn("h-10 rounded-full px-5 font-display text-sm font-bold transition-colors", filter === f.id ? "bg-ink text-bone" : "bg-bone ring-1 ring-ink/12 hover:ring-ink/40")}>
            {f.label}
          </button>
        ))}
      </div>
      {!feed.ready ? (
        <OrdersLoading />
      ) : shown.length ? (
        <ul className="space-y-3">{shown.map((o) => <OrderRow key={o.id} order={o} />)}</ul>
      ) : (
        <EmptyState icon={<Package />} title={orders.length ? "No orders here" : "No orders yet"} text={orders.length ? "Try another filter." : "Orders placed with this email appear here."} className="max-w-none">
          <TLink href="/shop" className={linkButton}>Browse the shop</TLink>
          <TLink href="/track-order" className={ghostButton}>Track an order</TLink>
        </EmptyState>
      )}
    </div>
  );
}

export function AccountOrderDetail({ profile, id }: { profile: Profile; id: string }) {
  const feed = useCustomerOrders(profile.email);
  const order = feed.orders.find((o) => o.id === id);
  if (!feed.ready) return <OrdersLoading />;
  if (!order) {
    return (
      <EmptyState headingAs="h1" icon={<Package />} title="We can't find that order" text="It may belong to a different account, or have been placed in another browser." className="max-w-none">
        <TLink href="/account/orders" className={linkButton}>Back to your orders</TLink>
      </EmptyState>
    );
  }
  return (
    <div>
      <TLink href="/account/orders" className="mb-6 inline-block text-sm font-bold underline-offset-4 hover:underline">← All orders</TLink>
      <OrderDetail order={order} titleAsHeading />
    </div>
  );
}

/* ---------------------------------------------------------------- addresses */

type Draft = { id?: string; label: string; fullName: string; phone: string; line1: string; line2: string; city: string; province: string; postalCode: string; isDefault: boolean };
const blank = (p: Profile): Draft => ({ label: "Home", fullName: p.name, phone: p.phone, line1: "", line2: "", city: "", province: "", postalCode: "", isDefault: p.addresses.length === 0 });

function AddressForm({ draft, onCancel, onSave }: { draft: Draft; onCancel: () => void; onSave: (d: Draft) => void | Promise<void> }) {
  const [d, setD] = useState(draft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!d.label.trim()) err.label = "Give this address a name, like Home or Office.";
    if (d.fullName.trim().length < 2) err.fullName = "Please enter a full name.";
    if (!isPkMobile(d.phone)) err.phone = "Enter a Pakistani mobile number, like 0300 1234567.";
    if (d.line1.trim().length < 5) err.line1 = "Please enter the house number and street.";
    if (!d.city.trim()) err.city = "Please choose or type a city.";
    if (!d.province) err.province = "Please choose a province.";
    if (d.postalCode.trim() && !/^\d{4,5}$/.test(d.postalCode.trim())) err.postalCode = "Postal codes are 5 digits.";
    setErrors(err);
    if (!Object.keys(err).length) onSave(d);
  };
  return (
    <form onSubmit={submit} noValidate className="rounded-[2rem] bg-bone p-6 shadow-paper ring-2 ring-ink/10 sm:p-8">
      <h2 className="display-sm mb-6">{d.id ? "Edit address" : "Add an address"}</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name this address" value={d.label} onChange={(e) => set({ label: e.target.value })} error={errors.label} />
        <span className="hidden sm:block" />
        <Field label="Full name" autoComplete="name" value={d.fullName} onChange={(e) => set({ fullName: e.target.value })} error={errors.fullName} />
        <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" value={d.phone} onChange={(e) => set({ phone: e.target.value })} error={errors.phone} />
        <Field label="House, street and area" className="sm:col-span-2" autoComplete="address-line1" value={d.line1} onChange={(e) => set({ line1: e.target.value })} error={errors.line1} />
        <Field label="Apartment, landmark" optional className="sm:col-span-2" value={d.line2} onChange={(e) => set({ line2: e.target.value })} />
        <div>
          <Field label="City" list="acct-cities" value={d.city} onChange={(e) => set({ city: e.target.value, province: provinceOf(e.target.value) ?? d.province })} error={errors.city} />
          <datalist id="acct-cities">{CITIES.map((c) => <option key={c.name} value={c.name} />)}</datalist>
        </div>
        <SelectField label="Province" placeholder="Choose a province" options={PROVINCES} value={d.province} onChange={(e) => set({ province: e.target.value })} error={errors.province} />
        <Field label="Postal code" optional inputMode="numeric" value={d.postalCode} onChange={(e) => set({ postalCode: e.target.value })} error={errors.postalCode} className="sm:max-w-48" />
      </div>
      <CheckField className="mt-6" checked={d.isDefault} onChange={(e) => set({ isDefault: e.target.checked })} label="Use as my default address" />
      <div className="mt-8 flex flex-wrap gap-3">
        <PrimaryButton type="submit">Save address</PrimaryButton>
        <button type="button" onClick={onCancel} className="inline-flex h-14 items-center rounded-full px-8 font-display font-bold ring-2 ring-ink/20 hover:ring-ink">Cancel</button>
      </div>
    </form>
  );
}

export function AccountAddresses({ profile }: { profile: Profile }) {
  const { actions } = useAccount();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [problem, setProblem] = useState("");
  const run = async (action: Promise<{ ok: boolean; error?: string }>) => {
    const res = await action;
    setProblem(res.ok ? "" : (res.error ?? "That didn't work. Please try again."));
    return res.ok;
  };
  const edit = (a: SavedAddress) => setEditing({ id: a.id, label: a.label, fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2 ?? "", city: a.city, province: a.province, postalCode: a.postalCode ?? "", isDefault: a.isDefault });
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="display-md">Saved addresses</h1>
        {!editing && (
          <button type="button" onClick={() => setEditing(blank(profile))} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 font-display text-sm font-bold text-bone transition-transform hover:scale-105">
            <Plus className="h-4 w-4" /> Add an address
          </button>
        )}
      </div>
      {problem && <Notice tone="error" className="mb-6">{problem}</Notice>}
      {editing && (
        <div className="mb-8">
          <AddressForm
            key={editing.id ?? "new"}
            draft={editing}
            onCancel={() => setEditing(null)}
            onSave={async (d) => {
              const saved = await run(actions.saveAddress({ id: d.id, label: d.label.trim(), fullName: d.fullName.trim(), phone: d.phone.trim(), line1: d.line1.trim(), line2: d.line2.trim() || undefined, city: d.city.trim(), province: d.province as SavedAddress["province"], postalCode: d.postalCode.trim() || undefined, isDefault: d.isDefault }));
              if (saved) setEditing(null);
            }}
          />
        </div>
      )}
      {profile.addresses.length ? (
        <ul className="grid gap-5 md:grid-cols-2">
          {profile.addresses.map((a) => (
            <li key={a.id} className="flex flex-col rounded-[1.75rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5">
              <div className="flex items-center justify-between gap-3">
                <p className="font-display text-lg font-extrabold">{a.label}</p>
                {a.isDefault && <span className="inline-flex items-center gap-1.5 rounded-full bg-sage/45 px-3 py-1 text-xs font-extrabold uppercase tracking-wider"><Star className="h-3 w-3" /> Default</span>}
              </div>
              <address className="mt-4 flex-1 text-[0.95rem] not-italic leading-relaxed text-ink/85">
                <span className="block font-semibold">{a.fullName}</span>
                {a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />
                {a.city}{a.postalCode ? ` ${a.postalCode}` : ""}, {a.province}<br />
                {a.phone}
              </address>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-ink/10 pt-4">
                <button type="button" onClick={() => edit(a)} className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold ring-1 ring-ink/20 hover:ring-ink"><Pencil className="h-4 w-4" /> Edit</button>
                {!a.isDefault && <button type="button" onClick={() => run(actions.setDefaultAddress(a.id))} className="inline-flex h-10 items-center rounded-full px-4 text-sm font-bold ring-1 ring-ink/20 hover:ring-ink">Make default</button>}
                <button type="button" onClick={() => run(actions.removeAddress(a.id))} aria-label={`Delete ${a.label}`} className="ml-auto inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold text-clay-deep hover:bg-clay/12"><Trash2 className="h-4 w-4" /> Delete</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        !editing && (
          <EmptyState icon={<MapPin />} title="No saved addresses" text="Save an address once and it is ready at checkout." className="max-w-none">
            <button type="button" onClick={() => setEditing(blank(profile))} className={linkButton}>Add an address</button>
          </EmptyState>
        )
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- settings */

function ChangePasswordForm() {
  const { actions } = useAccount();
  const [form, setForm] = useState({ current: "", next: "", again: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!form.current) err.current = "Please enter your current password.";
    if (form.next.length < 8) err.next = "Use at least 8 characters.";
    else if (form.next === form.current) err.next = "Choose a password you haven't used here before.";
    if (form.again !== form.next) err.again = "The two passwords don't match.";
    setErrors(err);
    if (Object.keys(err).length) return;
    setState("busy");
    const res = await actions.changePassword(form.current, form.next);
    if (!res.ok) {
      setState("idle");
      return setErrors({ ...(res.fields?.currentPassword ? { current: res.fields.currentPassword } : {}), ...(res.fields?.newPassword ? { next: res.fields.newPassword } : {}), ...(res.fields?.currentPassword || res.fields?.newPassword ? {} : { form: res.error }) });
    }
    setForm({ current: "", next: "", again: "" });
    setState("done");
    window.setTimeout(() => setState("idle"), 4000);
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:grid-cols-2 sm:p-8" aria-labelledby="pw-title">
      <div className="sm:col-span-2">
        <h2 id="pw-title" className="display-sm">Change your password</h2>
        <p className="mt-2 max-w-[56ch] text-[0.95rem] text-ink-soft">You will stay signed in here and be signed out on your other devices.</p>
      </div>
      <Field label="Current password" type="password" autoComplete="current-password" className="sm:col-span-2" value={form.current} onChange={(e) => set({ current: e.target.value })} error={errors.current} />
      <Field label="New password" type="password" autoComplete="new-password" value={form.next} onChange={(e) => set({ next: e.target.value })} error={errors.next} hint="At least 8 characters." />
      <Field label="Repeat the new password" type="password" autoComplete="new-password" value={form.again} onChange={(e) => set({ again: e.target.value })} error={errors.again} />
      {errors.form && <Notice tone="error" className="sm:col-span-2">{errors.form}</Notice>}
      <div className="flex items-center gap-4 sm:col-span-2">
        <PrimaryButton type="submit" busy={state === "busy"}>Update password</PrimaryButton>
        {state === "done" && <span className="font-semibold text-sage-deep" role="status">Password updated.</span>}
      </div>
    </form>
  );
}

export function AccountSettings({ profile }: { profile: Profile }) {
  const router = useRouter();
  const { live, actions } = useAccount();
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [news, setNews] = useState(profile.newsletter);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [delPassword, setDelPassword] = useState("");
  const [delError, setDelError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (name.trim().length < 2) err.name = "Please enter your name.";
    if (!isPkMobile(phone)) err.phone = "Enter a Pakistani mobile number, like 0300 1234567.";
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    const res = await actions.updateProfile({ name: name.trim(), phone: phone.trim(), newsletter: news });
    setBusy(false);
    if (!res.ok) return setErrors({ ...(res.fields ?? {}), form: res.error });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 3000);
  };

  const remove = async () => {
    setDelError("");
    if (live && !delPassword) return setDelError("Please enter your password to confirm.");
    setDeleting(true);
    const res = await actions.deleteAccount(delPassword);
    setDeleting(false);
    if (!res.ok) return setDelError(res.fields?.password ?? res.error);
    router.push("/");
  };

  return (
    <div className="space-y-10">
      <h1 className="display-md">Account settings</h1>
      <form onSubmit={submit} noValidate className="grid gap-5 rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:grid-cols-2 sm:p-8">
        <Field label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
        <Field label="Mobile number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} />
        <Field label="Email" className="sm:col-span-2" value={profile.email} readOnly hint={live ? "This is how you sign in and how we match your orders. To change it, please contact us." : "Your email identifies your orders, so it can't be changed in the demo."} />
        <CheckField className="sm:col-span-2" checked={news} onChange={(e) => setNews(e.target.checked)} label="Send me new arrivals and offers" />
        {errors.form && <Notice tone="error" className="sm:col-span-2">{errors.form}</Notice>}
        <div className="flex items-center gap-4 sm:col-span-2">
          <PrimaryButton type="submit" busy={busy}>Save changes</PrimaryButton>
          {saved && <span className="font-semibold text-sage-deep" role="status">Saved.</span>}
        </div>
      </form>
      {live && <ChangePasswordForm />}
      <section className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8" aria-labelledby="del-title">
        <h2 id="del-title" className="display-sm">Delete this account</h2>
        <p className="mt-3 max-w-[56ch] text-[0.95rem] text-ink-soft">
          {live ? "This removes your login, profile and saved addresses. Orders you have already placed are kept, because we need them for delivery and our records." : "This removes your profile and saved addresses from this browser. Your past orders stay in the demo store."}
        </p>
        {confirm ? (
          <div className="mt-5 grid max-w-md gap-4">
            <p className="font-display font-bold">Delete {profile.email}?</p>
            {live && <Field label="Your password" type="password" autoComplete="current-password" value={delPassword} onChange={(e) => setDelPassword(e.target.value)} error={delError} />}
            {!live && delError && <Notice tone="error">{delError}</Notice>}
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={deleting} onClick={remove} className="inline-flex h-12 items-center rounded-full bg-clay-deep px-6 font-display font-bold text-bone disabled:opacity-60">{deleting ? "Deleting…" : "Yes, delete it"}</button>
              <button type="button" onClick={() => { setConfirm(false); setDelPassword(""); setDelError(""); }} className="inline-flex h-12 items-center rounded-full px-6 font-display font-bold ring-2 ring-ink/20 hover:ring-ink">Keep it</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirm(true)} className="mt-5 inline-flex h-12 items-center gap-2 rounded-full px-6 font-display font-bold text-clay-deep ring-2 ring-clay-deep/50 hover:bg-clay-deep hover:text-bone">
            <Trash2 className="h-4 w-4" /> Delete my account
          </button>
        )}
      </section>
      {!live && <Notice tone="warning">Demo accounts are saved in this browser only. Connect a real authentication service to make them permanent and secure.</Notice>}
    </div>
  );
}
