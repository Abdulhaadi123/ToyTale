import { ArrowRight } from "lucide-react";
import { getCatalog } from "@/server/catalog";
import { isBackendConfigured } from "@/server/firebase/config";
import { getSettings } from "@/server/settings";
import { ProductArt } from "@/components/product/art";
import { TLink } from "@/components/shell/Transition";
import { SectionTitle } from "@/components/ui/SectionTitle";

const SHOWN = 10;

/** Shop by category: ten illustrated tiles and a link to the rest. */
export async function CategoryGrid() {
  const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
  const categories = catalog.categories.filter((c) => !(isBackendConfigured() && settings.hiddenCategories.includes(c.id)));
  const tiles = categories.slice(0, SHOWN);
  return (
    <section className="bg-paper section-y-sm" aria-labelledby="cats-title">
      <div className="page-container">
        <SectionTitle
          eyebrow="Shop by category"
          id="cats-title" title="Find the right kind of toy"
         
          actions={
            <TLink href="/shop" className="group inline-flex items-center gap-2 font-display font-bold underline-offset-4 hover:underline">
              All {categories.length} categories <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </TLink>
          }
        />
        <ul className="mt-12 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-5">
          {tiles.map((c) => (
            <li key={c.id}>
              <TLink href={`/category/${c.id}`} className="group block h-full overflow-hidden rounded-[1.75rem] p-4 pb-5 shadow-paper ring-1 ring-ink/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-5" style={{ backgroundColor: c.tint }}>
                <div className="mx-auto aspect-square w-[78%] transition-transform duration-500 group-hover:scale-105">
                  <ProductArt art={c.art} palette={c.palette} />
                </div>
                <p className="mt-3 font-display text-[1.02rem] font-extrabold leading-tight sm:text-[1.1rem]">{c.name}</p>
                <p className="mt-1 text-sm text-ink/70">{catalog.inCategory(c.id).length} toys</p>
              </TLink>
            </li>
          ))}
        </ul>
        <ul className="no-scrollbar -mx-[var(--gutter)] mt-7 flex gap-2.5 overflow-x-auto px-[var(--gutter)] pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0" aria-label="More categories">
          {categories.slice(SHOWN).map((c) => (
            <li key={c.id} className="shrink-0">
              <TLink href={`/category/${c.id}`} className="inline-flex h-11 items-center rounded-full bg-bone px-5 font-display text-sm font-bold shadow-paper transition-all hover:-translate-y-0.5 hover:bg-ink hover:text-bone">
                {c.name}
              </TLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
