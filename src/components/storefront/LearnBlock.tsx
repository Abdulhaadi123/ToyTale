import { ArrowRight, Atom, Blocks, BookOpenText, Puzzle } from "lucide-react";
import { PRODUCTS, productsInCategory } from "@/data/catalog";
import { sortProducts } from "@/lib/commerce/filters";
import { ProductCard } from "@/components/product/ProductCard";
import { TLink } from "@/components/shell/Transition";
import { SectionTitle } from "@/components/ui/SectionTitle";

const GOALS = [
  { icon: Atom, label: "STEM & coding", href: "/shop?purpose=stem-coding", text: "Gears, circuits and code" },
  { icon: BookOpenText, label: "Early learning", href: "/shop?purpose=early-learning", text: "Letters, numbers and words" },
  { icon: Puzzle, label: "Logic & strategy", href: "/shop?purpose=logic-strategy", text: "Puzzles and thinking games" },
  { icon: Blocks, label: "Science discovery", href: "/shop?purpose=science-discovery", text: "Experiments and microscopes" },
] as const;

/** The educational highlight: why these toys, ways to browse by learning goal, and four to start with. */
export function LearnBlock() {
  const picks = sortProducts(productsInCategory("educational-toys").filter((p) => p.stock > 0), "popular").slice(0, 4);
  const total = PRODUCTS.filter((p) => p.purposes.length > 0).length;
  return (
    <section className="bg-bone section-y-sm" aria-labelledby="learn-title">
      <div className="page-container grid items-start gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] lg:gap-16">
        <div className="rounded-[2.4rem] bg-sage/35 p-8 sm:p-10 lg:sticky lg:top-[calc(var(--chrome-offset)+0.75rem)]">
          <p className="eyebrow text-ink/85">Educational toys</p>
          <h2 id="learn-title" className="display-md mt-5">Learning that feels like play.</h2>
          <p className="body mt-5 text-ink/80">
            The best learning toys never feel like homework. Browse {total} toys by what they help a child practise, then pick the one that matches what they are curious about today.
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {GOALS.map(({ icon: Icon, label, href, text }) => (
              <li key={label}>
                <TLink href={href} className="flex h-full items-center gap-3.5 rounded-2xl bg-bone p-4 shadow-paper transition-all hover:-translate-y-0.5 hover:shadow-lift">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mustard/35">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-display text-[0.95rem] font-bold leading-tight">{label}</span>
                    <span className="block text-[0.82rem] text-ink-soft">{text}</span>
                  </span>
                </TLink>
              </li>
            ))}
          </ul>
          <TLink href="/category/educational-toys" className="group mt-8 inline-flex h-12 items-center gap-2.5 rounded-full bg-ink px-6 font-display font-bold text-bone transition-transform hover:scale-105">
            Shop educational toys <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </TLink>
        </div>

        <div>
          <SectionTitle eyebrow="Good places to start" title="Popular learning toys" />
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6">
            {picks.map((p) => (
              <li key={p.id} className="min-w-0">
                <ProductCard product={p} list={picks.map((x) => x.id)} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
