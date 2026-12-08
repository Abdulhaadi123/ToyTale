"use client";

import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Gift, Heart, PackageCheck, ShieldAlert } from "lucide-react";
import { isPkMobile } from "@/data/locations";
import { api } from "@/lib/api";
import type { Profile, SessionInfo } from "@/lib/account/types";
import { useAccountStore } from "@/store/useAccountStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { TLink } from "@/components/shell/Transition";
import { CheckField, Field, Notice, PrimaryButton } from "@/components/ui/Form";

/**
 * Only allow same-site paths as a place to go after logging in. The address is resolved the way a browser reads it
 * (a backslash counts as a slash, and tabs and new lines are ignored), so tricks such as "/\evil.com" or "/\t/evil.com",
 * which a plain "starts with a single slash" check lets through, end up on another site and are refused.
 */
function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/")) return "/account";
  try {
    const site = "http://same.site";
    const url = new URL(value, site);
    if (url.origin !== site) return "/account";
    const path = url.pathname + url.search + url.hash;
    // "/..//evil.com" tidies up to "//evil.com", which would be another site, so read the tidied address once more
    return new URL(path, site).origin === site ? path : "/account";
  } catch {
    return "/account";
  }
}

function AuthShell({ title, intro, children, footer }: { title: string; intro: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="hidden flex-col justify-between rounded-[2.4rem] bg-sage/35 p-10 lg:flex">
        <div>
          <p className="eyebrow text-ink/70">Your ToyTale account</p>
          <h2 className="display-md mt-5">Shopping that remembers you.</h2>
        </div>
        <ul className="mt-10 space-y-6">
          {[
            [PackageCheck, "Follow every order", "See where your parcel is and what it contained."],
            [Heart, "Keep a wishlist", "Save ideas for birthdays and gifts."],
            [Gift, "Faster checkout", "Your addresses are ready when you are."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Heart;
            return (
              <li key={t as string} className="flex gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-bone shadow-paper">
                  <I className="h-5 w-5 text-clay" />
                </span>
                <span>
                  <span className="block font-display font-bold">{t as string}</span>
                  <span className="text-[0.93rem] text-ink/75">{d as string}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="rounded-[2.4rem] bg-bone p-7 shadow-paper ring-1 ring-ink/5 sm:p-10">
        <h1 className="display-md">{title}</h1>
        <p className="mt-3 text-ink-soft">{intro}</p>
        <div className="mt-8">{children}</div>
        <div className="mt-8 border-t border-ink/10 pt-6 text-[0.95rem] text-ink-soft">{footer}</div>
      </div>
    </div>
  );
}

function DemoNote() {
  if (useBackendLive()) return null;
  return (
    <Notice tone="warning" className="mb-6">
      <span className="flex gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
        <span>
          <strong>Demo accounts.</strong> Accounts live in this browser only. Passwords are not stored or checked, because there is no server yet.
        </span>
      </span>
    </Notice>
  );
}

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const live = useBackendLive();
  const login = useAccountStore((s) => s.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) err.email = "Please enter a valid email address.";
    if (!password) err.password = "Please enter your password.";
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    if (live) {
      const res = await api<{ user: SessionInfo; profile: Profile }>("POST", "/api/auth/login", { email, password });
      setBusy(false);
      if (!res.ok) return setErrors({ ...(res.fields ?? {}), form: res.error });
      useSessionStore.getState().setSession(res.data.user, res.data.profile);
      // the shop owner lands in the admin panel, never in the customer account pages
      return router.push(res.data.user.role === "admin" && !next.startsWith("/admin") ? "/admin" : next);
    }
    await new Promise((r) => setTimeout(r, 500));
    const res = login(email);
    setBusy(false);
    if (!res.ok) setErrors({ form: res.error });
    else router.push(next);
  };

  return (
    <AuthShell
      title="Welcome back"
      intro="Log in to see your orders, wishlist and saved addresses."
      footer={
        <>
          New here?{" "}
          <TLink href={`/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-ink underline underline-offset-4">
            Create an account
          </TLink>
        </>
      }
    >
      <DemoNote />
      <form onSubmit={submit} noValidate className="grid gap-5">
        <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        <div className="-mt-2 text-right text-sm">
          <TLink href="/forgot-password" className="font-semibold underline underline-offset-4">
            Forgot your password?
          </TLink>
        </div>
        {errors.form && <Notice tone="error">{errors.form}</Notice>}
        <PrimaryButton type="submit" busy={busy}>
          Log in
        </PrimaryButton>
      </form>
    </AuthShell>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const live = useBackendLive();
  const register = useAccountStore((s) => s.register);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", newsletter: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (form.name.trim().length < 2) err.name = "Please enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) err.email = "Please enter a valid email address.";
    if (!isPkMobile(form.phone)) err.phone = "Enter a Pakistani mobile number, like 0300 1234567.";
    if (form.password.length < 8) err.password = "Use at least 8 characters.";
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    if (live) {
      const res = await api<{ user: SessionInfo; profile: Profile }>("POST", "/api/auth/register", form);
      setBusy(false);
      if (!res.ok) return setErrors({ ...(res.fields ?? {}), form: res.error });
      useSessionStore.getState().setSession(res.data.user, res.data.profile);
      return router.push(next);
    }
    await new Promise((r) => setTimeout(r, 600));
    const res = register({ name: form.name, email: form.email, phone: form.phone, newsletter: form.newsletter });
    setBusy(false);
    if (!res.ok) setErrors({ form: res.error });
    else router.push(next);
  };

  return (
    <AuthShell
      title="Create your account"
      intro="It takes a minute and makes checkout quicker."
      footer={
        <>
          Already have an account?{" "}
          <TLink href="/login" className="font-bold text-ink underline underline-offset-4">
            Log in
          </TLink>
        </>
      }
    >
      <DemoNote />
      <form onSubmit={submit} noValidate className="grid gap-5">
        <Field label="Full name" autoComplete="name" value={form.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} />
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => set({ email: e.target.value })} error={errors.email} />
        <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" value={form.phone} onChange={(e) => set({ phone: e.target.value })} error={errors.phone} />
        <Field label="Password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => set({ password: e.target.value })} error={errors.password} hint="At least 8 characters." />
        <CheckField checked={form.newsletter} onChange={(e) => set({ newsletter: e.target.checked })} label="Send me new arrivals and offers" hint="You can change this any time in settings." />
        {errors.form && <Notice tone="error">{errors.form}</Notice>}
        <PrimaryButton type="submit" busy={busy}>
          Create account
        </PrimaryButton>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordForm() {
  const live = useBackendLive();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Please enter a valid email address.");
    setError("");
    setState("busy");
    if (live) {
      const res = await api("POST", "/api/auth/forgot", { email });
      if (!res.ok) {
        setState("idle");
        return setError(res.fields?.email ?? res.error);
      }
      return setState("done");
    }
    await new Promise((r) => setTimeout(r, 700));
    setState("done");
  };

  return (
    <AuthShell
      title="Reset your password"
      intro="Enter your email and we will send you a link to choose a new password."
      footer={
        <TLink href="/login" className="font-bold text-ink underline underline-offset-4">
          ← Back to log in
        </TLink>
      }
    >
      {state === "done" ? (
        <div className="space-y-4">
          <Notice tone="success">If there is an account for <strong>{email.trim()}</strong>, a reset link is on its way. Please check your spam folder too.</Notice>
          {!live && <Notice tone="warning">Demo store: no email is sent, and there is no password to reset. You can simply log in with your email.</Notice>}
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="grid gap-5">
          <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          <PrimaryButton type="submit" busy={state === "busy"}>
            Send reset link
          </PrimaryButton>
        </form>
      )}
    </AuthShell>
  );
}
