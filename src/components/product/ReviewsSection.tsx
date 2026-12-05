"use client";

import { useMemo, useState } from "react";
import { Star } from "lucide-react";
import { reviewsFor, type Review } from "@/data/reviews";
import type { ProductSummary } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { ratingDistribution } from "@/lib/commerce/related";
import { reviewService } from "@/lib/services";
import { useHydrated } from "@/hooks/useHydrated";
import { useAdminStore } from "@/store/useAdminStore";
import { RatingStars } from "@/components/ui/RatingStars";

function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Your rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className="grid h-10 w-10 place-items-center rounded-full transition-transform hover:scale-110">
          <Star className={cn("h-7 w-7", n <= value ? "fill-mustard text-mustard" : "text-ink/25")} strokeWidth={n <= value ? 0 : 1.8} />
        </button>
      ))}
    </div>
  );
}

/** Rating summary, the reviews, and a form to write one (demo: it waits for approval in the admin). */
export function ReviewsSection({
  product,
  live = false,
  liveReviews = [],
  showSamples = true,
}: {
  product: Pick<ProductSummary, "id" | "name" | "rating" | "reviewCount">;
  /** Firebase is on: the reviews come from the database and new ones wait for approval there */
  live?: boolean;
  /** the approved customer reviews of this toy (live shop) */
  liveReviews?: Review[];
  /** the starter shop's sample reviews are still on show (live shop) */
  showSamples?: boolean;
}) {
  const hydrated = useHydrated();
  const local = useAdminStore((s) => s.localReviews);
  const status = useAdminStore((s) => s.reviewStatus);
  const [shown, setShown] = useState(4);
  const [form, setForm] = useState({ rating: 0, name: "", title: "", body: "" });
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [error, setError] = useState("");

  // with real reviews the page shows only those; sample reviews appear only while the shop still has no real ones
  const sampleShown = live ? liveReviews.length === 0 && showSamples && product.reviewCount > 0 : true;
  const all = useMemo<Review[]>(() => {
    if (live) return liveReviews.length ? liveReviews : sampleShown ? reviewsFor(product, 10).filter((r) => r.status === "approved") : [];
    const sample = reviewsFor(product, 10);
    const mine = hydrated ? local.filter((r) => r.productId === product.id) : [];
    return [...mine, ...sample].map((r) => ({ ...r, status: status[r.id] ?? r.status })).filter((r) => r.status === "approved");
  }, [product, local, status, hydrated, live, liveReviews, sampleShown]);

  const dist = ratingDistribution(product.rating, product.reviewCount);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.rating) return setError("Please choose a star rating.");
    if (form.name.trim().length < 2) return setError("Please add your name.");
    if (form.body.trim().length < 10) return setError("Please write a sentence or two about the toy.");
    setError("");
    setState("busy");
    try {
      await reviewService.submit({ productId: product.id, author: form.name.trim(), city: "", rating: form.rating, title: form.title.trim() || "My review", body: form.body.trim() });
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Please try again.");
      setState("idle");
    }
  };

  const field = "w-full rounded-2xl bg-bone px-5 py-3.5 text-[0.95rem] outline-none ring-1 ring-ink/12 focus:ring-2 focus:ring-clay";

  return (
    <section id="reviews" className="bg-bone section-y-sm" aria-labelledby="reviews-title">
      <div className="page-container grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-20">
        <div>
          <p className="eyebrow mb-4 text-ink-soft">Reviews</p>
          <h2 id="reviews-title" className="display-md">What other families say</h2>
          {product.reviewCount > 0 ? (
          <div className="mt-8 flex items-end gap-5">
            <p className="font-display text-[4.2rem] font-extrabold leading-none tracking-tight">{product.rating.toFixed(1)}</p>
            <div className="pb-2">
              <RatingStars value={product.rating} showValue={false} size={18} />
              <p className="mt-1.5 text-sm text-ink-soft">{product.reviewCount} {product.reviewCount === 1 ? "review" : "reviews"}</p>
            </div>
          </div>
          ) : (
            <p className="mt-8 max-w-[28ch] text-lg leading-snug text-ink/80">No reviews yet. Be the first to tell other families what you think.</p>
          )}
          {product.reviewCount > 0 && (
          <ul className="mt-8 space-y-2.5" aria-label="Rating breakdown">
            {dist.map((n, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                <span className="w-10 shrink-0 font-semibold tabular-nums">{5 - i} ★</span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink/10">
                  <span className="block h-full rounded-full bg-mustard" style={{ width: `${(n / Math.max(1, product.reviewCount)) * 100}%` }} />
                </span>
                <span className="w-8 text-right tabular-nums text-ink-soft">{n}</span>
              </li>
            ))}
          </ul>
          )}
          {sampleShown && <p className="mt-8 rounded-2xl bg-ink/6 p-4 text-sm leading-relaxed text-ink-soft">These are sample reviews for the demo store, shown to demonstrate the layout. Real reviews will replace them once the shop is live.</p>}
        </div>

        <div>
          <ul className="divide-y divide-ink/10">
            {all.slice(0, shown).map((r) => (
              <li key={r.id} className="py-7 first:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <RatingStars value={r.rating} showValue={false} />
                  <span className="text-sm text-ink-soft">{formatDate(r.date)}</span>
                </div>
                <h3 className="mt-3 font-display text-lg font-extrabold">{r.title}</h3>
                <p className="mt-2 max-w-[62ch] leading-relaxed text-ink/80">{r.body}</p>
                <p className="mt-3 text-sm font-semibold">
                  {r.author}
                  {r.city && <span className="font-normal text-ink-soft"> · {r.city}</span>}
                  {live && liveReviews.length > 0 ? (
                    r.verified && <span className="ml-2 rounded-full bg-sage/40 px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-wider text-ink">Bought this toy</span>
                  ) : (
                    <span className="ml-2 rounded-full bg-ink/8 px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-wider text-ink-soft">Sample review</span>
                  )}
                </p>
              </li>
            ))}
          </ul>
          {shown < all.length && (
            <button type="button" onClick={() => setShown((n) => n + 4)} className="mt-4 h-12 rounded-full px-7 font-display font-bold ring-2 ring-ink/20 transition-colors hover:bg-ink hover:text-bone hover:ring-ink">
              Show more reviews
            </button>
          )}

          <div className="mt-14 rounded-[2rem] bg-paper p-7 shadow-paper sm:p-9">
            <h3 className="display-sm">Write a review</h3>
            {state === "done" ? (
              <p className="mt-4 rounded-2xl bg-sage/35 p-5 font-semibold" role="status">
                {live ? "Thank you! Your review will appear here once we have had a look at it." : "Thank you! Your review is waiting for approval. In this demo you can approve it under Admin → Reviews."}
              </p>
            ) : (
              <form onSubmit={submit} className="mt-5 grid gap-4" noValidate>
                <StarInput value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="rv-name" className="sr-only">Your name</label>
                    <input id="rv-name" className={field} placeholder="Your name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} autoComplete="name" />
                  </div>
                  <div>
                    <label htmlFor="rv-title" className="sr-only">Review title</label>
                    <input id="rv-title" className={field} placeholder="Title (optional)" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
                  </div>
                </div>
                <label htmlFor="rv-body" className="sr-only">Your review</label>
                <textarea id="rv-body" className={cn(field, "min-h-32 resize-y")} placeholder={`What did you and your child think of the ${product.name}?`} value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} />
                {error && <p className="text-sm font-semibold text-clay-deep" role="alert">{error}</p>}
                <div>
                  <button type="submit" disabled={state === "busy"} className="h-12 rounded-full bg-ink px-8 font-display font-bold text-bone transition-transform hover:scale-105 disabled:opacity-60">
                    {state === "busy" ? "Sending…" : "Submit review"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
