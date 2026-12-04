"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { trapFocus } from "@/lib/focus";
import { lockScroll, unlockScroll } from "@/lib/scroll";

export function AdminPage({ title, intro, actions, children }: { title: string; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(1.7rem,2.6vw,2.2rem)] font-extrabold leading-tight tracking-tight">{title}</h1>
          {intro && <p className="mt-1.5 max-w-[60ch] text-[0.95rem] text-ink-soft">{intro}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function Card({ title, actions, children, className, flush }: { title?: string; actions?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cn("min-w-0 rounded-[1.5rem] bg-bone shadow-paper ring-1 ring-ink/5", className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-4 px-6 pb-1 pt-5">
          {title && <h2 className="font-display text-[1.05rem] font-extrabold">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={flush ? "" : "p-6"}>{children}</div>
    </section>
  );
}

export function StatTile({ label, value, hint, tone }: { label: string; value: string | number; hint?: string; tone?: "warn" }) {
  return (
    <div className="rounded-[1.4rem] bg-bone p-5 shadow-paper ring-1 ring-ink/5">
      <p className="text-sm font-semibold text-ink-soft">{label}</p>
      <p className={cn("mt-2 whitespace-nowrap font-display text-[clamp(1.4rem,1.9vw,1.85rem)] font-extrabold leading-none tracking-tight tabular-nums", tone === "warn" && "text-clay-deep")}>{value}</p>
      {hint && <p className="mt-2 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

const PILL: Record<string, string> = {
  neutral: "bg-ink/8 text-ink",
  good: "bg-sage/45 text-ink",
  warn: "bg-mustard/35 text-ink",
  bad: "bg-clay/18 text-clay-deep",
  info: "bg-sky/45 text-ink",
};
export function Pill({ tone = "neutral", children }: { tone?: keyof typeof PILL; children: ReactNode }) {
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold", PILL[tone])}>{children}</span>;
}

export const tableWrap = "relative -mx-1 overflow-x-auto px-1";
export const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-ink-soft";
export const td = "px-4 py-3.5 align-middle text-[0.92rem]";
export const rowCls = "border-t border-ink/8 transition-colors hover:bg-ink/[0.03]";

export const smallInput =
  "h-11 rounded-full bg-paper px-4 text-sm text-ink outline-none ring-1 ring-ink/15 placeholder:text-ink/40 focus:ring-2 focus:ring-clay";

export function SmallButton({ tone = "default", className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "default" | "dark" | "danger" }) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-bold transition-all disabled:cursor-not-allowed disabled:opacity-45",
        tone === "dark" ? "bg-ink text-bone hover:scale-105 active:scale-95" : tone === "danger" ? "text-clay-deep ring-1 ring-clay-deep/40 hover:bg-clay-deep hover:text-bone" : "ring-1 ring-ink/20 hover:ring-ink",
        className
      )}
    />
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 border-t border-ink/8 px-4 py-3.5">
      <p className="text-sm text-ink-soft">
        Page {page} of {pages}
      </p>
      <div className="flex gap-2">
        <SmallButton onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </SmallButton>
        <SmallButton onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </SmallButton>
      </div>
    </nav>
  );
}

/** A centred dialog with a focus trap, Escape to close and a locked page behind it. */
export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    lockScroll();
    const t = window.setTimeout(() => ref.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus({ preventScroll: true }), 60);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "Tab" && ref.current) trapFocus(e, ref.current);
    };
    document.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", key);
      unlockScroll();
      opener?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto p-4 sm:p-8" role="presentation">
      <div className="fixed inset-0 bg-ink/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={cn("relative my-auto w-full rounded-[1.75rem] bg-bone p-6 shadow-lift sm:p-8", wide ? "max-w-3xl" : "max-w-lg")}>
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 className="font-display text-xl font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink/8 hover:bg-ink hover:text-bone">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
