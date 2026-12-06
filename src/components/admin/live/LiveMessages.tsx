"use client";

import { useCallback, useState } from "react";
import { Check, Mail, RotateCcw, Trash2 } from "lucide-react";
import { adminApi, useAdminResource, type MessageRow } from "@/lib/admin/liveApi";
import { formatDateTime } from "@/lib/format";
import { Notice } from "@/components/ui/Form";
import { AdminPage, Card, Dialog, Pill, SmallButton } from "../ui";
import { LoadGate } from "./LoadGate";

/** Messages sent from the contact form. */
export function LiveMessages() {
  const load = useCallback(() => adminApi.messages(), []);
  const { state, reload, mutate } = useAdminResource(load);
  const [view, setView] = useState<"new" | "done" | "all">("new");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<MessageRow | null>(null);

  const mark = async (m: MessageRow, status: "new" | "done") => {
    setError("");
    const res = await adminApi.setMessageStatus(m.id, status);
    if (res.ok) mutate((d) => ({ messages: d.messages.map((x) => (x.id === m.id ? { ...x, status } : x)) }));
    else setError(res.error);
  };
  const remove = async () => {
    const m = deleting;
    setDeleting(null);
    if (!m) return;
    const res = await adminApi.removeMessage(m.id);
    if (res.ok) mutate((d) => ({ messages: d.messages.filter((x) => x.id !== m.id) }));
    else setError(res.error);
  };

  return (
    <LoadGate state={state} reload={reload}>
      {({ messages }) => {
        const count = (s: "new" | "done") => messages.filter((m) => m.status === s).length;
        const shown = messages.filter((m) => view === "all" || m.status === view);
        const tabs = [
          { id: "new" as const, label: "To answer", n: count("new") },
          { id: "done" as const, label: "Answered", n: count("done") },
          { id: "all" as const, label: "All", n: messages.length },
        ];
        return (
          <AdminPage title="Messages" intro="Everything sent from the contact form. Reply by email, then mark it as answered.">
            {error && <Notice tone="error" className="mb-5">{error}</Notice>}
            <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Message status">
              {tabs.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={view === t.id} onClick={() => setView(t.id)} className={`h-10 rounded-full px-5 text-sm font-bold transition-colors ${view === t.id ? "bg-ink text-bone" : "bg-bone ring-1 ring-ink/12 hover:ring-ink/40"}`}>
                  {t.label} <span className="ml-1 tabular-nums opacity-70">{t.n}</span>
                </button>
              ))}
            </div>
            <Card flush>
              <ul className="divide-y divide-ink/8">
                {shown.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 p-5 sm:p-6">
                    <div className="min-w-0 flex-1 basis-[22rem]">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        <Pill tone={m.status === "new" ? "warn" : "good"}>{m.status === "new" ? "To answer" : "Answered"}</Pill>
                        <span className="text-sm text-ink-soft">{formatDateTime(m.createdAt)}</span>
                        <Pill tone="neutral">{m.topic}</Pill>
                      </div>
                      <p className="mt-2.5 font-display font-bold">{m.name} <span className="font-normal text-ink-soft">· {m.email}</span></p>
                      <p className="mt-1 max-w-[70ch] whitespace-pre-line text-[0.95rem] leading-relaxed text-ink/80">{m.message}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a href={`mailto:${encodeURIComponent(m.email).replace(/%40/g, "@")}?subject=${encodeURIComponent(`Re: ${m.topic}`)}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-bone transition-transform hover:scale-105"><Mail className="h-4 w-4" /> Reply</a>
                      {m.status === "new" ? (
                        <SmallButton onClick={() => void mark(m, "done")}><Check className="h-4 w-4" /> Mark answered</SmallButton>
                      ) : (
                        <SmallButton onClick={() => void mark(m, "new")}><RotateCcw className="h-4 w-4" /> Reopen</SmallButton>
                      )}
                      <SmallButton tone="danger" onClick={() => setDeleting(m)} aria-label={`Delete the message from ${m.name}`}><Trash2 className="h-4 w-4" /></SmallButton>
                    </div>
                  </li>
                ))}
                {shown.length === 0 && <li className="px-4 py-14 text-center text-ink-soft">{messages.length ? "Nothing here. All caught up." : "No messages yet."}</li>}
              </ul>
            </Card>
            <Dialog open={!!deleting} onClose={() => setDeleting(null)} title="Delete this message?">
              <p className="text-[0.95rem] leading-relaxed text-ink-soft">It is removed for good.</p>
              <div className="mt-6 flex gap-3">
                <SmallButton tone="danger" onClick={() => void remove()}>Delete message</SmallButton>
                <SmallButton onClick={() => setDeleting(null)}>Keep it</SmallButton>
              </div>
            </Dialog>
          </AdminPage>
        );
      }}
    </LoadGate>
  );
}
