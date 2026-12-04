import { ArrowRight, BookOpen } from "lucide-react";
import { productOf } from "@/data/catalog";
import { TOY_CATALOG } from "@/data/toys";
import { ProductMedia } from "@/components/product/ProductMedia";
import { TLink } from "@/components/shell/Transition";

/** A calm doorway into the storybook. It sits apart from the shopping, so the story never gets in the way. */
export function StoryTeaser() {
  const toys = TOY_CATALOG.slice(0, 3);
  return (
    <section className="relative overflow-hidden bg-ink text-bone section-y-sm" aria-labelledby="story-title">
      <div className="page-container grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-20">
        <div>
          <p className="eyebrow flex items-center gap-2.5 text-mustard">
            <BookOpen className="h-4 w-4" /> The ToyTale story
          </p>
          <h2 id="story-title" className="display-lg mt-5" style={{ ["--fs" as string]: "clamp(2rem, 4vw, 3.4rem)" }}>
            Every toy starts a story.
          </h2>
          <p className="lead-sm mt-6 max-w-[44ch] text-bone/75">
            Behind some of our favourite toys live little characters, and a storybook you can scroll through. It is a separate, slower place, made for browsing with your child.
          </p>
          <div className="mt-9 flex flex-wrap gap-3.5">
            <TLink href="/story" className="inline-flex h-14 items-center gap-2.5 rounded-full bg-mustard px-8 font-display font-bold text-ink transition-transform hover:scale-105">
              Read our story <ArrowRight className="h-5 w-5" />
            </TLink>
            <TLink href="/about" className="inline-flex h-14 items-center rounded-full px-8 font-display font-bold ring-2 ring-bone/35 transition-colors hover:bg-bone hover:text-ink">
              About us
            </TLink>
          </div>
        </div>
        <ul className="grid grid-cols-3 gap-3.5 sm:gap-5">
          {toys.map((t) => (
            <li key={t.id}>
              <TLink href={`/product/${productOf(t).slug}`} className="group block">
                <span className="block overflow-hidden rounded-[1.6rem] ring-1 ring-bone/15 transition-transform duration-500 group-hover:-translate-y-1.5">
                  <ProductMedia product={productOf(t)} sizes="(min-width: 1024px) 14rem, 30vw" hoverZoom />
                </span>
                <span className="mt-4 block font-display text-[0.95rem] font-extrabold leading-tight">{t.character.name}</span>
                <span className="mt-0.5 block text-[0.82rem] leading-snug text-bone/65">{t.character.role}</span>
              </TLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
