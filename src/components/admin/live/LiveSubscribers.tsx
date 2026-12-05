"use client";

import { useCallback, useState } from "react";
import { Download, X } from "lucide-react";
import { adminApi, useAdminResource } from "@/lib/admin/liveApi";
import { formatDate } from "@/lib/format";
import { Notice } from "@/components/ui/Form";
import { Card, SmallButton } from "../ui";

/** The mailing list: how many people joined, a spreadsheet download and a way to remove an address. */
export function LiveSubscribers() {
  const load = useCallback(() => adminApi.subscribers(), []);
  const { state, reload, mutate } = useAdminResource(load);
  const [error, setError] = useState("");
  const [all, setAll] = useState(false);

  const remove = async (id: string) => {
    setError("");
    const res = await adminApi.removeSubscriber(id);
    if (res.ok) mutate((d) => ({ subscribers: d.subscribers.filter((s) => s.id !== id) }));
    else setError(res.error);
  };

  if (state.status === "loading") return <div className="mt-8 h-32 animate-pulse rounded-[1.5rem] bg-ink/6" />;
  if (state.status === "error") {
    return (
      <Notice tone="error" className="mt-8">
        {state.error} <button type="button" onClick={reload} className="font-bold underline underline-offset-4">Try again</button>
      </Notice>
    );
  }
  const list = state.data.subscribers;
  const shown = all ? list : list.slice(0, 8);
  return (
    <div className="mt-8">
      <Card
        title={`Newsletter list (${list.length})`}
        actions={
          list.length > 0 ? (
            <a href="/api/admin/subscribers?format=csv" download="toytale-newsletter.csv" className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-bone transition-transform hover:scale-105"><Download className="h-4 w-4" /> Download for Excel</a>
          ) : undefined
        }
      >
        {error && <Notice tone="error" className="mb-4">{error}</Notice>}
        {list.length === 0 ? (
          <p className="text-sm text-ink-soft">Nobody has joined yet. People join from the footer of every page, or by ticking the box when they create an account.</p>
        ) : (
          <>
            <ul className="divide-y divide-ink/8">
              {shown.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <span className="min-w-0 truncate font-semibold">{s.email}</span>
                  <span className="flex shrink-0 items-center gap-3 text-ink-soft">
                    {formatDate(s.subscribedAt)}
                    <button type="button" onClick={() => void remove(s.id)} aria-label={`Remove ${s.email} from the list`} className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/10"><X className="h-4 w-4" /></button>
                  </span>
                </li>
              ))}
            </ul>
            {list.length > 8 && <SmallButton onClick={() => setAll((v) => !v)} className="mt-4">{all ? "Show fewer" : `Show all ${list.length}`}</SmallButton>}
          </>
        )}
      </Card>
    </div>
  );
}
