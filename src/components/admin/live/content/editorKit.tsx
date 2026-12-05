"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ExternalLink, Plus, X } from "lucide-react";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { adminApi, type ContentView } from "@/lib/admin/liveApi";
import type { ContentKey } from "@/data/content";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Notice, PrimaryButton } from "@/components/ui/Form";
import { Card, Dialog, Pill, SmallButton, smallInput } from "../../ui";

/** What every editor of one saveable part is given by the screen that holds them. */
export interface PartProps<T> {
  value: T;
  original: T;
  savedAt?: string;
  onSaved: (key: ContentKey, data: unknown) => void;
  onReset: (key: ContentKey) => void;
}

/** The little rules for the text boxes that accept formatting (policies and FAQ answers). */
export function FormatHelp({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs leading-relaxed text-ink-soft", className)}>
      A blank line starts a new paragraph. Start a line with <code className="rounded bg-ink/8 px-1">- </code> for a bullet point. Write <code className="rounded bg-ink/8 px-1">**bold**</code> for bold and{" "}
      <code className="rounded bg-ink/8 px-1">[words](/page)</code> for a link.
    </p>
  );
}

/** The {{placeholders}} a text may use, with what each is right now. */
export function PlaceholderHelp({ tokens }: { tokens: ContentView["tokens"] }) {
  return (
    <details className="group rounded-[1.5rem] bg-bone p-5 shadow-paper ring-1 ring-ink/5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display font-extrabold [&::-webkit-details-marker]:hidden">
        Words that fill themselves in
        <span className="text-sm font-semibold text-ink-soft group-open:hidden">Show</span>
        <span className="hidden text-sm font-semibold text-ink-soft group-open:inline">Hide</span>
      </summary>
      <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-ink-soft">
        Type a word in double curly brackets, like <code className="rounded bg-ink/8 px-1">{"{{returnDays}}"}</code>, and the shop swaps it for the real value from your Settings. When you change your delivery price or return days in Settings, every page with that word follows, so you never type it twice.
      </p>
      <dl className="mt-4 grid gap-x-8 gap-y-2.5 text-sm sm:grid-cols-2">
        {tokens.map((t) => (
          <div key={t.name} className="min-w-0">
            <dt>
              <code className="rounded bg-ink/8 px-1 font-semibold">{`{{${t.name}}}`}</code> <span className="text-ink-soft">{t.label}</span>
            </dt>
            <dd className="mt-0.5 truncate text-ink">{t.value ? t.value.split("\n")[0] : <span className="text-ink-soft">(empty right now)</span>}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

/** Up, down and remove buttons for one row of a list. */
export function RowTools({ index, count, onMove, onRemove, label, canRemove = true }: { index: number; count: number; onMove: (to: number) => void; onRemove: () => void; label: string; canRemove?: boolean }) {
  const btn = "grid h-8 w-8 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <span className="flex shrink-0 items-center gap-0.5">
      <button type="button" className={btn} onClick={() => onMove(index - 1)} disabled={index === 0} aria-label={`Move ${label} up`}>
        <ArrowUp className="h-4 w-4" />
      </button>
      <button type="button" className={btn} onClick={() => onMove(index + 1)} disabled={index === count - 1} aria-label={`Move ${label} down`}>
        <ArrowDown className="h-4 w-4" />
      </button>
      <button type="button" className={btn} onClick={onRemove} disabled={!canRemove} aria-label={`Remove ${label}`}>
        <X className="h-4 w-4" />
      </button>
    </span>
  );
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export const replaceAt = <T,>(list: T[], index: number, value: T): T[] => list.map((x, i) => (i === index ? value : x));
export const removeAt = <T,>(list: T[], index: number): T[] => list.filter((_, i) => i !== index);

/**
 * One saveable part of the page text: it keeps the owner's draft, says whether it differs from what is live, saves it,
 * shows the server's complaints next to the fields, and can go back to the original wording.
 */
export function SectionEditor<T>({
  contentKey,
  title,
  intro,
  viewHref,
  value,
  original,
  savedAt,
  onSaved,
  onReset,
  children,
}: {
  contentKey: ContentKey;
  title: string;
  intro?: ReactNode;
  viewHref?: string;
  value: T;
  original: T;
  savedAt?: string;
  onSaved: (key: ContentKey, data: unknown) => void;
  onReset: (key: ContentKey) => void;
  children: (draft: T, setDraft: (next: T) => void, errors: Record<string, string>) => ReactNode;
}) {
  const [draft, setDraft] = useState<T>(value);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // the saved text changed (a save or a reset): start the draft again from it
  const valueKey = useMemo(() => JSON.stringify(value), [value]);
  const [seenKey, setSeenKey] = useState(valueKey);
  if (seenKey !== valueKey) {
    setSeenKey(valueKey);
    setDraft(JSON.parse(valueKey) as T);
  }

  const dirty = JSON.stringify(draft) !== valueKey;
  const isOriginal = JSON.stringify(original) === valueKey && !savedAt;

  const set = (next: T) => {
    setDraft(next);
    setMessage(null);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const res = await adminApi.saveContent(contentKey, draft);
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fields ?? {});
      setMessage({ tone: "error", text: res.fields && Object.keys(res.fields).length ? "Some fields need a look. They are marked below." : res.error });
      return;
    }
    setErrors({});
    onSaved(contentKey, res.data.data);
    setMessage({ tone: "success", text: "Saved. Your shop shows this now." });
  };

  const reset = async () => {
    setConfirming(false);
    setSaving(true);
    const res = await adminApi.resetContent(contentKey);
    setSaving(false);
    if (!res.ok && res.status !== 404) {
      setMessage({ tone: "error", text: res.error });
      return;
    }
    setErrors({});
    onReset(contentKey);
    setMessage({ tone: "success", text: "Back to the original text." });
  };

  return (
    <Card
      title={title}
      actions={
        <span className="flex flex-wrap items-center gap-2">
          {savedAt ? <Pill tone="good">Changed by you · {formatDateTime(savedAt)}</Pill> : <Pill>Original text</Pill>}
          {viewHref && (
            <Link href={viewHref} target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold ring-1 ring-ink/20 hover:ring-ink/50">
              View <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </span>
      }
    >
      {intro && <p className="mb-5 max-w-[70ch] text-sm leading-relaxed text-ink-soft">{intro}</p>}
      {children(draft, set, errors)}
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-ink/10 pt-5">
        <PrimaryButton type="button" busy={saving} disabled={!dirty || saving} onClick={() => void save()}>
          Save changes
        </PrimaryButton>
        {dirty && (
          <SmallButton onClick={() => set(JSON.parse(valueKey) as T)} disabled={saving}>
            Undo my edits
          </SmallButton>
        )}
        {!isOriginal && (
          <SmallButton onClick={() => setConfirming(true)} disabled={saving} className="sm:ml-auto">
            Go back to the original text
          </SmallButton>
        )}
      </div>
      {message && (
        <Notice tone={message.tone} className="mt-4">
          {message.text}
        </Notice>
      )}
      <Dialog open={confirming} onClose={() => setConfirming(false)} title="Go back to the original text?">
        <p className="text-[0.95rem] leading-relaxed text-ink-soft">Your own wording for this part is removed and the text that came with the shop is shown again. This can&rsquo;t be undone.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <SmallButton tone="danger" onClick={() => void reset()}>
            Yes, go back
          </SmallButton>
          <SmallButton onClick={() => setConfirming(false)}>Keep my text</SmallButton>
        </div>
      </Dialog>
    </Card>
  );
}

/** Pick toys by name, keep them in order, and take them out again. */
export function ProductPicker({ ids, onChange, max, label }: { ids: string[]; onChange: (ids: string[]) => void; max: number; label: string }) {
  const catalog = useCatalog();
  const [q, setQ] = useState("");
  const matches = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return catalog.products.filter((p) => !ids.includes(p.id) && (p.name.toLowerCase().includes(term) || p.id.includes(term))).slice(0, 8);
  }, [q, ids, catalog.products]);
  const full = ids.length >= max;
  return (
    <div>
      <p className="mb-2 font-display text-[0.95rem] font-bold">{label}</p>
      {ids.length > 0 && (
        <ol className="mb-3 divide-y divide-ink/8 rounded-2xl bg-paper ring-1 ring-ink/10">
          {ids.map((id, i) => (
            <li key={id} className="flex items-center justify-between gap-3 px-4 py-2">
              <span className={cn("min-w-0 truncate text-sm font-semibold", !catalog.byId[id] && "text-clay-deep")}>
                {catalog.byId[id]?.name ?? `${id} (not in the shop any more)`}
              </span>
              <RowTools index={i} count={ids.length} onMove={(to) => onChange(move(ids, i, to))} onRemove={() => onChange(removeAt(ids, i))} label={catalog.byId[id]?.name ?? id} />
            </li>
          ))}
        </ol>
      )}
      {full ? (
        <p className="text-sm text-ink-soft">That is the most you can show here ({max}). Remove one to add another.</p>
      ) : (
        <div className="relative">
          <label className="sr-only" htmlFor={`pick-${label}`}>
            Search for a toy to add
          </label>
          <input id={`pick-${label}`} className={cn(smallInput, "w-full")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a toy's name to add it…" autoComplete="off" />
          {matches.length > 0 && (
            <ul className="mt-2 divide-y divide-ink/8 overflow-hidden rounded-2xl bg-bone shadow-paper ring-1 ring-ink/10">
              {matches.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange([...ids, p.id]);
                      setQ("");
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold hover:bg-ink/5"
                  >
                    <Plus className="h-4 w-4 shrink-0" /> <span className="truncate">{p.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
