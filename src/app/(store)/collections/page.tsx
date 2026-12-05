import type { Metadata } from "next";
import { getCatalog } from "@/server/catalog";
import { ProductArt } from "@/components/product/art";
import { ProductThumb } from "@/components/product/ProductThumb";
import { PageIntro } from "@/components/shop/PageIntro";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "Collections",
  description: "Hand-picked collections of toys by age and idea: The Littles, The Builders, The Inventors, gift guides and more.",
  alternates: { canonical: "/collections" },
};

export default async function CollectionsPage() {
  const catalog = await getCatalog();
  return (
    <>
      <PageIntro
        eyebrow="Curated"
        title="Collections"
        intro="Hand-picked sets of toys that belong together, by age, by idea or by occasion."
        crumbs={[{ label: "Home", href: "/" }, { label: "Collections" }]}
      />
      <section className="page-container section-y-sm">
        {catalog.collections.length === 0 && <p className="mx-auto max-w-[44ch] py-16 text-center text-ink-soft">There are no collections right now. <TLink href="/shop" className="font-bold underline underline-offset-4">Browse all the toys</TLink> instead.</p>}
        <ul className="grid gap-6 md:grid-cols-2 lg:gap-8">
          {catalog.collections.map((c) => {
            const items = catalog.inCollection(c.id);
            return (
              <li key={c.id}>
                <TLink
                  href={`/collections/${c.id}`}
                  className="group relative flex h-full flex-col overflow-hidden rounded-[2.2rem] p-7 shadow-paper ring-1 ring-ink/5 transition-all duration-500 ease-out-expo hover:-translate-y-1 hover:shadow-lift sm:p-9"
                  style={{ backgroundColor: c.tint }}
                >
                  <div className="flex items-start justify-between gap-6">
                    <div className="min-w-0">
                      <p className="eyebrow text-ink/85">{c.kicker}</p>
                      <h2 className="display-md mt-3 group-hover:underline group-hover:underline-offset-4">{c.name}</h2>
                    </div>
                    <div className="h-24 w-24 shrink-0 rounded-[1.6rem] bg-bone/55 p-2 transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105 sm:h-28 sm:w-28">
                      <ProductArt art={c.art} palette={c.palette} />
                    </div>
                  </div>
                  <p className="body mt-5 max-w-[46ch] text-ink/80">{c.blurb}</p>
                  {c.storyLine && <p className="story-voice mt-3 text-[1.1rem] leading-snug text-ink/85">{c.storyLine}</p>}
                  <div className="mt-auto flex items-end justify-between gap-4 pt-8">
                    <ul className="flex -space-x-3" aria-label="A few toys in this collection">
                      {items.slice(0, 4).map((p) => (
                        <li key={p.id} className="h-14 w-14 overflow-hidden rounded-full ring-[3px]" style={{ ["--tw-ring-color" as string]: c.tint }}>
                          <ProductThumb product={p} sizes="56px" />
                        </li>
                      ))}
                    </ul>
                    <span className="font-display text-sm font-bold">{items.length} toys →</span>
                  </div>
                </TLink>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
