import { ArrowRight } from "lucide-react";
import { getCatalog } from "@/server/catalog";
import { ProductThumb } from "@/components/product/ProductThumb";
import { TLink } from "@/components/shell/Transition";
import { SectionTitle } from "@/components/ui/SectionTitle";

/** Featured collections: curated groups with three real toys from each. */
export async function CollectionsBlock() {
  const catalog = await getCatalog();
  if (catalog.collections.length === 0) return null; // the owner has switched them all off
  const featured = catalog.collections.slice(0, 3);
  const more = catalog.collections.slice(3, 7);
  return (
    <section className="bg-paper-deep section-y-sm" aria-labelledby="collections-title">
      <div className="page-container">
        <SectionTitle
          eyebrow="Featured collections"
          id="collections-title" title="Hand-picked, by age and idea"
         
          actions={
            <TLink href="/collections" className="group inline-flex items-center gap-2 font-display font-bold underline-offset-4 hover:underline">
              All collections <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </TLink>
          }
        />
        <ul className="mt-12 grid gap-5 lg:grid-cols-3">
          {featured.map((c) => {
            const items = catalog.pick(c.productIds).slice(0, 3);
            return (
              <li key={c.id}>
                <TLink href={`/collections/${c.id}`} className="group flex h-full flex-col overflow-hidden rounded-[2.2rem] p-7 shadow-paper ring-1 ring-ink/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-8" style={{ backgroundColor: c.tint }}>
                  <p className="eyebrow text-ink/85">{c.kicker}</p>
                  <h3 className="display-md mt-3">{c.name}</h3>
                  <p className="mt-3 line-clamp-3 text-[0.95rem] leading-relaxed text-ink/80">{c.blurb}</p>
                  <div className="mt-7 flex -space-x-5 pt-1">
                    {items.map((p, i) => (
                      <span key={p.id} className="relative block w-[34%] overflow-hidden rounded-[1.4rem] shadow-paper ring-4 ring-white/40 transition-transform duration-500 group-hover:-translate-y-1" style={{ zIndex: 3 - i, transitionDelay: `${i * 40}ms` }}>
                        <ProductThumb product={p} sizes="140px" />
                      </span>
                    ))}
                  </div>
                  <span className="mt-auto inline-flex items-center gap-2 pt-7 font-display font-bold">
                    Shop the collection <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </TLink>
              </li>
            );
          })}
        </ul>
        <ul className="no-scrollbar -mx-[var(--gutter)] mt-6 flex gap-3 overflow-x-auto px-[var(--gutter)] pb-1 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
          {more.map((c) => (
            <li key={c.id} className="shrink-0 lg:shrink">
              <TLink href={`/collections/${c.id}`} className="flex h-full min-w-[15rem] items-center justify-between gap-4 rounded-[1.5rem] bg-bone p-5 shadow-paper transition-all hover:-translate-y-0.5 hover:shadow-lift">
                <span>
                  <span className="block font-display font-bold leading-tight">{c.name}</span>
                  <span className="mt-1 block text-sm text-ink-soft">{c.kicker}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0" />
              </TLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
