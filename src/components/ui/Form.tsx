"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/cn";

export const inputClass =
  "h-[3.25rem] w-full rounded-2xl bg-paper px-5 text-[0.95rem] text-ink outline-none ring-1 ring-ink/15 transition-shadow placeholder:text-ink/40 focus:ring-2 focus:ring-clay disabled:opacity-60 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-clay-deep";

function Shell({ id, label, error, hint, optional, children, className }: { id: string; label: string; error?: string; hint?: string; optional?: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between gap-3 text-sm font-semibold">
        <span>{label}</span>
        {optional && <span className="text-xs font-medium text-ink-soft">Optional</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-clay-deep">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}

const describe = (id: string, error?: string, hint?: string) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function Field({
  label, error, hint, optional, className, id: given, ...input
}: { label: string; error?: string; hint?: string; optional?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const id = given ?? `f${auto}`;
  return (
    <Shell id={id} label={label} error={error} hint={hint} optional={optional} className={className}>
      <input id={id} aria-invalid={!!error || undefined} aria-describedby={describe(id, error, hint)} className={inputClass} {...input} />
    </Shell>
  );
}

export function SelectField({
  label, error, hint, optional, className, id: given, options, placeholder, ...select
}: { label: string; error?: string; hint?: string; optional?: boolean; options: readonly string[] | readonly { value: string; label: string }[]; placeholder?: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const id = given ?? `f${auto}`;
  return (
    <Shell id={id} label={label} error={error} hint={hint} optional={optional} className={className}>
      <select id={id} aria-invalid={!!error || undefined} aria-describedby={describe(id, error, hint)} className={cn(inputClass, "appearance-none bg-[length:1.1rem] bg-[right_1.1rem_center] bg-no-repeat pr-12")} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231b2742' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...select}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const v = typeof o === "string" ? { value: o, label: o } : o;
          return (
            <option key={v.value} value={v.value}>
              {v.label}
            </option>
          );
        })}
      </select>
    </Shell>
  );
}

export function TextAreaField({
  label, error, hint, optional, className, id: given, ...area
}: { label: string; error?: string; hint?: string; optional?: boolean } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const id = given ?? `f${auto}`;
  return (
    <Shell id={id} label={label} error={error} hint={hint} optional={optional} className={className}>
      <textarea id={id} aria-invalid={!!error || undefined} aria-describedby={describe(id, error, hint)} className={cn(inputClass, "min-h-28 resize-y py-3.5")} {...area} />
    </Shell>
  );
}

export function CheckField({ label, hint, className, ...input }: { label: ReactNode; hint?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3.5 text-[0.95rem] leading-snug", className)}>
      <span className="relative mt-0.5 grid h-6 w-6 shrink-0 place-items-center">
        <input type="checkbox" className="peer absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-lg bg-paper ring-2 ring-ink/25 transition-colors checked:bg-ink checked:ring-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay" {...input} />
        <Check className="pointer-events-none relative h-4 w-4 text-bone opacity-0 peer-checked:opacity-100" strokeWidth={3.4} />
      </span>
      <span>
        {label}
        {hint && <span className="mt-0.5 block text-sm text-ink-soft">{hint}</span>}
      </span>
    </label>
  );
}

export function Notice({ tone = "info", children, className }: { tone?: "info" | "success" | "warning" | "error"; children: ReactNode; className?: string }) {
  const palette = { info: "bg-ink/6", success: "bg-sage/35", warning: "bg-mustard/30", error: "bg-clay/15 text-clay-deep" }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-2xl px-5 py-4 text-[0.93rem] leading-relaxed", palette, className)}>
      {children}
    </div>
  );
}

export function PrimaryButton({ className, busy, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || busy}
      className={cn("inline-flex h-14 items-center justify-center gap-2.5 rounded-full bg-ink px-8 font-display text-base font-bold text-bone transition-transform duration-300 ease-spring hover:scale-[1.03] active:scale-95 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:scale-100", className)}
    >
      {busy && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-bone/40 border-t-bone" />}
      {children}
    </button>
  );
}
