"use client";

import { useMemo, useState } from "react";
import { Check, EyeOff } from "lucide-react";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { reviewsFor, type Review, type ReviewStatus } from "@/data/reviews";
import { formatDate } from "@/lib/format";
import { useAdminStore } from "@/store/useAdminStore";
import { RatingStars } from "@/components/ui/RatingStars";
import { AdminPage, Card, Pager, Pill, SmallButton } from "./ui";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { LiveReviews } from "./live/LiveReviews";

const PER = 10;
function DemoReviews() {
  const { products } = useCatalog();
  const NAME_BY_ID = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p.name])), [products]);
  const SAMPLE: Review[] = useMemo(() => products.flatMap((p) => reviewsFor(p, 10)), [products]);
  const local = useAdminStore((s) => s.localReviews);
  const decisions = useAdminStore((s) => s.reviewStatus);
  const setStatus = useAdminStore((s) => s.setReviewStatus);
  const created = useAdminStore((s) => s.created);
  const [view, setView] = useState<"pending" | ReviewStatus | "all">("pending");
  const [page, setPage] = useState(1);

  const all = useMemo(() => [...local, ...SAMPLE].map((r) => ({ ...r, status: decisions[r.id] ?? r.status })), [local, SAMPLE, decisions]);
  const count = (s: ReviewStatus) => all.filter((r) => r.status === s).length;
  const shown = useMemo(() => all.filter((r) => view === "all" || r.status === view).sort((a, b) => b.date.localeCompare(a.date)), [all, view]);
  const pages = Math.max(1, Math.ceil(shown.length / PER));
  const current = Math.min(page, pages);
  const rows = shown.slice((current - 1) * PER, current * PER);
  const nameOf = (id: string) => NAME_BY_ID[id] ?? created.find((c) => c.id === id)?.name ?? id;

  const tabs: { id: typeof view; label: string; n: number }[] = [
    { id: "pending", label: "Waiting", n: count("pending") },
    { id: "approved", label: "Approved", n: count("approved") },
    { id: "hidden", label: "Hidden", n: count("hidden") },
    { id: "all", label: "All", n: all.length },
  ];

  return (
    <AdminPage title="Reviews" intro="Approve or hide customer reviews. Only approved reviews appear on product pages. Reviews written in the store arrive here as waiting.">
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Review status">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={view === t.id} onClick={() => { setView(t.id); setPage(1); }} className={`h-10 rounded-full px-5 text-sm font-bold transition-colors ${view === t.id ? "bg-ink text-bone" : "bg-bone ring-1 ring-ink/12 hover:ring-ink/40"}`}>
            {t.label} <span className="ml-1 tabular-nums opacity-70">{t.n}</span>
          </button>
        ))}
      </div>
      <Card flush>
        <ul className="divide-y divide-ink/8">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 p-5 sm:p-6">
              <div className="min-w-0 flex-1 basis-[22rem]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <RatingStars value={r.rating} showValue={false} />
                  <span className="text-sm text-ink-soft">{formatDate(r.date)}</span>
                  <Pill tone={r.status === "approved" ? "good" : r.status === "pending" ? "warn" : "neutral"}>{r.status === "pending" ? "Waiting" : r.status === "approved" ? "Approved" : "Hidden"}</Pill>
                  {r.local && <Pill tone="info">Written in the store</Pill>}
                </div>
                <p className="mt-2.5 font-display font-bold">{r.title}</p>
                <p className="mt-1 max-w-[70ch] text-[0.95rem] leading-relaxed text-ink/80">{r.body}</p>
                <p className="mt-2.5 text-sm text-ink-soft">{r.author}{r.city ? `, ${r.city}` : ""} · on <strong className="font-semibold text-ink">{nameOf(r.productId)}</strong></p>
              </div>
              <div className="flex gap-2">
                {r.status !== "approved" && <SmallButton tone="dark" onClick={() => setStatus(r.id, "approved")}><Check className="h-4 w-4" /> Approve</SmallButton>}
                {r.status !== "hidden" && <SmallButton onClick={() => setStatus(r.id, "hidden")}><EyeOff className="h-4 w-4" /> Hide</SmallButton>}
              </div>
            </li>
          ))}
          {rows.length === 0 && <li className="px-4 py-14 text-center text-ink-soft">Nothing here. All caught up.</li>}
        </ul>
        <Pager page={current} pages={pages} onPage={setPage} />
      </Card>
      <p className="mt-5 text-sm text-ink-soft">Most reviews are generated sample content that shows how moderation works.</p>
    </AdminPage>
  );
}

/** With Firebase on, real customer reviews waiting for approval; otherwise the browser-only demo. */
export function AdminReviews() {
  return useBackendLive() ? <LiveReviews /> : <DemoReviews />;
}
