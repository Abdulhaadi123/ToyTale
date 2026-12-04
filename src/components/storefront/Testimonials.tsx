import { Quote } from "lucide-react";
import { TESTIMONIALS } from "@/data/reviews";
import { RatingStars } from "@/components/ui/RatingStars";
import { SectionTitle } from "@/components/ui/SectionTitle";

/** What parents say. These are sample testimonials for the demo and are labelled as such. */
export function Testimonials() {
  return (
    <section className="bg-bone section-y-sm" aria-labelledby="reviews-home-title">
      <div className="page-container">
        <SectionTitle eyebrow="Parents say" id="reviews-home-title" title="Played with, and loved" />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TESTIMONIALS.map((t) => (
            <li key={t.name} className="flex flex-col rounded-[2rem] bg-paper p-7 shadow-paper ring-1 ring-ink/5">
              <Quote className="h-7 w-7 text-clay/70" />
              <RatingStars value={t.rating} showValue={false} className="mt-4" />
              <blockquote className="mt-4 flex-1 text-[0.95rem] leading-relaxed text-ink/85">{t.text}</blockquote>
              <p className="mt-6 border-t border-ink/10 pt-4 text-sm">
                <span className="font-display font-bold">{t.name}</span>
                <span className="text-ink-soft"> · {t.city}</span>
                <span className="mt-0.5 block text-ink-soft">on {t.product}</span>
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-ink-soft">Sample testimonials shown to demonstrate the layout. Real customer reviews will replace them once the shop is live.</p>
      </div>
    </section>
  );
}
