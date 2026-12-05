"use client";

import { useCallback, useMemo, useState } from "react";
import { Download, Trash2, X } from "lucide-react";
import { adminApi, useAdminResource, type SearchReport } from "@/lib/admin/liveApi";
import { formatDate } from "@/lib/format";
import { Notice } from "@/components/ui/Form";
import { AdminPage, Card, Dialog, Pill, SmallButton, StatTile, rowCls, td, th, tableWrap } from "../ui";
import { LoadGate } from "./LoadGate";

const RANGES = [
  { days: 7, label: "Last 7 days" },
  { days: 30, label: "Last 30 days" },
  { days: 0, label: "All time" },
] as const;

const PAGE = 25;

/** What visitors search for, and which searches found nothing (the toys people wanted and did not find). */
export function LiveSearches() {
  const [days, setDays] = useState<number>(30);
  const [view, setView] = useState<"top" | "nothing">("top");
  const [all, setAll] = useState(false);
  const [error, setError] = useState("");
  const [clearing, setClearing] = useState(false);
  const load = useCallback(() => adminApi.searches(days), [days]);
  const { state, reload, mutate } = useAdminResource(load);

  const remove = async (id: string) => {
    setError("");
    const res = await adminApi.removeSearch(id);
    if (res.ok) {
      mutate((d) => {
        const gone = d.rows.find((r) => r.id === id);
        return gone
          ? { ...d, rows: d.rows.filter((r) => r.id !== id), totals: { searches: d.totals.searches - gone.count, terms: d.totals.terms - 1, noResults: d.totals.noResults - gone.noResults } }
          : d;
      });
    } else setError(res.error);
  };
  const clear = async () => {
    setClearing(false);
    setError("");
    const res = await adminApi.clearSearches();
    if (res.ok) reload();
    else setError(res.error);
  };

  const rangeTabs = (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Period">
      {RANGES.map((r) => (
        <button
          key={r.days}
          type="button"
          role="tab"
          aria-selected={days === r.days}
          onClick={() => {
            setDays(r.days);
            setAll(false);
          }}
          className={`h-10 rounded-full px-5 text-sm font-bold transition-colors ${days === r.days ? "bg-ink text-bone" : "bg-bone ring-1 ring-ink/15 hover:ring-ink/40"}`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <LoadGate state={state} reload={reload}>
        {(report) => (
          <SearchesScreen
            report={report}
            view={view}
            setView={(v) => {
              setView(v);
              setAll(false);
            }}
            all={all}
            setAll={setAll}
            days={days}
            rangeTabs={rangeTabs}
            error={error}
            onRemove={remove}
            onClear={() => setClearing(true)}
          />
        )}
      </LoadGate>
      <ClearSearchesDialog open={clearing} onClose={() => setClearing(false)} onConfirm={clear} />
    </>
  );
}

function SearchesScreen({
  report,
  view,
  setView,
  all,
  setAll,
  days,
  rangeTabs,
  error,
  onRemove,
  onClear,
}: {
  report: SearchReport;
  view: "top" | "nothing";
  setView: (v: "top" | "nothing") => void;
  all: boolean;
  setAll: (v: boolean) => void;
  days: number;
  rangeTabs: React.ReactNode;
  error: string;
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  const { rows, totals } = report;
  const nothing = useMemo(() => rows.filter((r) => r.noResults > 0).sort((a, b) => b.noResults - a.noResults || b.count - a.count), [rows]);
  const list = view === "top" ? rows : nothing;
  const shown = all ? list : list.slice(0, PAGE);
  const share = totals.searches ? Math.round((totals.noResults / totals.searches) * 100) : 0;

  return (
    <AdminPage
      title="Searches"
      intro="What visitors typed into the search box. Searches that found nothing are toys people wanted and could not find."
      actions={
        <>
          {rows.length > 0 && (
            <a
              href={`/api/admin/searches?days=${days}&format=csv`}
              download="toytale-searches.csv"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-bone transition-transform hover:scale-105 active:scale-95"
            >
              <Download className="h-4 w-4" /> Download spreadsheet
            </a>
          )}
          {rows.length > 0 && (
            <SmallButton tone="danger" onClick={onClear}>
              <Trash2 className="h-4 w-4" /> Clear the list
            </SmallButton>
          )}
        </>
      }
    >
      {error && <Notice tone="error" className="mb-5">{error}</Notice>}
      <div className="mb-6">{rangeTabs}</div>
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatTile label="Searches" value={totals.searches.toLocaleString("en-PK")} hint={days ? `in the last ${days} days` : "since the list started"} />
        <StatTile label="Different words" value={totals.terms.toLocaleString("en-PK")} />
        <StatTile label="Found nothing" value={totals.noResults.toLocaleString("en-PK")} hint={totals.searches ? `${share}% of searches` : undefined} tone={share >= 25 ? "warn" : undefined} />
      </div>

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Which searches">
        {(
          [
            { id: "top" as const, label: "Most searched", n: rows.length },
            { id: "nothing" as const, label: "Found nothing", n: nothing.length },
          ]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={view === t.id}
            onClick={() => setView(t.id)}
            className={`h-10 rounded-full px-5 text-sm font-bold transition-colors ${view === t.id ? "bg-ink text-bone" : "bg-bone ring-1 ring-ink/15 hover:ring-ink/40"}`}
          >
            {t.label} <span className="ml-1 tabular-nums opacity-70">{t.n}</span>
          </button>
        ))}
      </div>

      <Card flush>
        {list.length === 0 ? (
          <p className="p-6 text-sm text-ink-soft">
            {rows.length === 0
              ? "Nothing has been searched yet in this period. Searches are saved as visitors use the search box on your shop."
              : "Every search in this period found something."}
          </p>
        ) : (
          <div className={tableWrap}>
            <table className="w-full min-w-[34rem] border-collapse">
              <caption className="sr-only">{view === "top" ? "The most searched words" : "Searches that found nothing"}</caption>
              <thead>
                <tr>
                  <th scope="col" className={th}>Search</th>
                  <th scope="col" className={`${th} text-right`}>Times</th>
                  <th scope="col" className={th}>Found nothing</th>
                  <th scope="col" className={th}>Last searched</th>
                  <th scope="col" className={th}><span className="sr-only">Remove</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id} className={rowCls}>
                    <td className={`${td} font-semibold`}>{r.term}</td>
                    <td className={`${td} text-right tabular-nums`}>{r.count}</td>
                    <td className={td}>
                      {r.noResults > 0 ? <Pill tone={r.lastResults === 0 ? "bad" : "warn"}>{r.noResults === r.count ? "Always" : `${r.noResults} of ${r.count}`}</Pill> : <span className="text-ink-soft">No</span>}
                    </td>
                    <td className={`${td} whitespace-nowrap text-ink-soft`}>{formatDate(r.lastAt)}</td>
                    <td className={`${td} text-right`}>
                      <button type="button" onClick={() => onRemove(r.id)} aria-label={`Remove “${r.term}” from the list`} className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/10">
                        <X className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {list.length > PAGE && (
          <div className="border-t border-ink/8 p-4">
            <SmallButton onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${list.length}`}</SmallButton>
          </div>
        )}
      </Card>
      <p className="mt-5 max-w-[70ch] text-sm text-ink-soft">
        Only the words are saved. Nothing about the visitor is kept, and anything that looks like an email address, a link or a phone number is not saved at all.
      </p>
    </AdminPage>
  );
}

/** The "clear the list" confirmation, kept next to the screen that opens it. */
export function ClearSearchesDialog({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Clear every saved search?">
      <p className="text-[0.95rem] leading-relaxed text-ink-soft">This removes all the saved words and their counts. New searches will start the list again. It cannot be undone.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <SmallButton tone="danger" onClick={onConfirm}>
          Yes, clear the list
        </SmallButton>
        <SmallButton onClick={onClose}>Keep it</SmallButton>
      </div>
    </Dialog>
  );
}
