"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { Check, EyeOff, Trash2 } from "lucide-react";
import { useCatalog } from "@/components/backend/CatalogProvider";
import type { ReviewStatus } from "@/data/reviews";
import { adminApi, useAdminResource, type ReviewRow } from "@/lib/admin/liveApi";
import { formatDate } from "@/lib/format";
import { Notice } from "@/components/ui/Form";
import { RatingStars } from "@/components/ui/RatingStars";
import { AdminPage, Card, Dialog, Pager, Pill, SmallButton } from "../ui";
import { LoadGate } from "./LoadGate";

const PER = 10;

/** Customer reviews once Firebase is on: approving or hiding one updates the toy's star rating everywhere. */
export function LiveReviews() {
  const load = useCallback(() => adminApi.reviews(), []);
  const { state, reload, mutate } = useAdminResource(load);
  const { products } = useCatalog();
  const names = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products]);
  const [view, setView] = useState<"pending" | ReviewStatus | "all">("pending");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<ReviewRow | null>(null);

  const decide = async (r: ReviewRow, status: ReviewStatus) => {
    setError("");
    const res = await adminApi.setReviewStatus(r.id, status);
    if (res.ok) mutate((d) => ({ reviews: d.reviews.map((x) => (x.id === r.id ? { ...x, status } : x)) }));
    else setError(res.error);
  };
  const remove = async () => {
    const r = deleting;
    setDeleting(null);
    if (!r) return;
    const res = await adminApi.removeReview(r.id);
    if (res.ok) mutate((d) => ({ reviews: d.reviews.filter((x) => x.id !== r.id) }));
    else setError(res.error);
  };

  return (
    <LoadGate state={state} reload={reload}>
      {({ reviews }) => {
        const count = (s: ReviewStatus) => reviews.filter((r) => r.status === s).length;
        const shown = reviews.filter((r) => view === "all" || r.status === view);
        const pages = Math.max(1, Math.ceil(shown.length / PER));
        const current = Math.min(page, pages);
        const rows = shown.slice((current - 1) * PER, current * PER);
        const tabs: { id: typeof view; label: string; n: number }[] = [
          { id: "pending", label: "Waiting", n: count("pending") },
          { id: "approved", label: "Approved", n: count("approved") },
          { id: "hidden", label: "Hidden", n: count("hidden") },
          { id: "all", label: "All", n: reviews.length },
        ];
        return (
          <AdminPage title="Reviews" intro="Approve or hide customer reviews. Only approved reviews appear on product pages, and each toy's star rating is worked out from them.">
            {error && <Notice tone="error" className="mb-5">{error}</Notice>}
            <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Review status">
              {tabs.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={view === t.id} onClick={() => { setView(t.id); setPage(1); }} className={`h-10 rounded-full px-5 text-sm font-bold transition-colors ${view === t.id ? "bg-ink text-bone" : "bg-bone ring-1 ring-ink/12 hover:ring-ink/40"}`}>
                  {t.label} <span className="ml-1 tabular-nums opacity-70">{t.n}</span>
                </button>
              ))}
            </div>
            <Card flush>
              <ul className="divide-y divide-ink/8">
                {rows.map((r) => {
                  const p = names[r.productId];
                  return (
                    <li key={r.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 p-5 sm:p-6">
                      <div className="min-w-0 flex-1 basis-[22rem]">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                          <RatingStars value={r.rating} showValue={false} />
                          <span className="text-sm text-ink-soft">{formatDate(r.date)}</span>
                          <Pill tone={r.status === "approved" ? "good" : r.status === "pending" ? "warn" : "neutral"}>{r.status === "pending" ? "Waiting" : r.status === "approved" ? "Approved" : "Hidden"}</Pill>
                          {r.verified && <Pill tone="info">Bought this toy</Pill>}
                        </div>
                        <p className="mt-2.5 font-display font-bold">{r.title}</p>
                        <p className="mt-1 max-w-[70ch] text-[0.95rem] leading-relaxed text-ink/80">{r.body}</p>
                        <p className="mt-2.5 text-sm text-ink-soft">
                          {r.author}{r.city ? `, ${r.city}` : ""} · on{" "}
                          {p ? <Link href={`/product/${p.slug}`} className="font-semibold text-ink underline underline-offset-4">{p.name}</Link> : <strong className="font-semibold text-ink">{r.productId}</strong>}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {r.status !== "approved" && <SmallButton tone="dark" onClick={() => void decide(r, "approved")}><Check className="h-4 w-4" /> Approve</SmallButton>}
                        {r.status !== "hidden" && <SmallButton onClick={() => void decide(r, "hidden")}><EyeOff className="h-4 w-4" /> Hide</SmallButton>}
                        <SmallButton tone="danger" onClick={() => setDeleting(r)} aria-label={`Delete the review "${r.title}"`}><Trash2 className="h-4 w-4" /></SmallButton>
                      </div>
                    </li>
                  );
                })}
                {rows.length === 0 && <li className="px-4 py-14 text-center text-ink-soft">{reviews.length ? "Nothing here. All caught up." : "No reviews yet. When a customer writes one it waits here for you."}</li>}
              </ul>
              <Pager page={current} pages={pages} onPage={setPage} />
            </Card>
            <Dialog open={!!deleting} onClose={() => setDeleting(null)} title="Delete this review?">
              <p className="text-[0.95rem] leading-relaxed text-ink-soft">It is removed for good and the toy&rsquo;s rating is recalculated. To only take it off the page for a while, hide it instead.</p>
              <div className="mt-6 flex gap-3">
                <SmallButton tone="danger" onClick={() => void remove()}>Delete review</SmallButton>
                <SmallButton onClick={() => setDeleting(null)}>Keep it</SmallButton>
              </div>
            </Dialog>
          </AdminPage>
        );
      }}
    </LoadGate>
  );
}
