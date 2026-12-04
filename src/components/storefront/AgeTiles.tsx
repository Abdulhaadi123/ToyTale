import { AGE_BANDS } from "@/data/catalog";
import { getCatalog } from "@/server/catalog";
import { TLink } from "@/components/shell/Transition";
import { SectionTitle } from "@/components/ui/SectionTitle";

const COPY: Record<string, string> = {
  "0-1": "First textures, sounds and grasping.",
  "1-3": "Stacking, sorting and first words.",
  "3-5": "Pretend play, puzzles and early letters.",
  "5-8": "Building, experiments and board games.",
  "8-12": "Circuits, robots and strategy.",
  "12+": "Advanced kits and bigger challenges.",
};

/** Shop by age: six big, friendly targets. */
export async function AgeTiles() {
  const catalog = await getCatalog();
  return (
    <section id="shop-by-age" className="scroll-mt-28 bg-paper-deep section-y-sm" aria-labelledby="age-title">
      <div className="page-container">
        <SectionTitle eyebrow="Shop by age" id="age-title" title="Toys that fit your child right now" />
        <ul className="mt-12 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-6">
          {AGE_BANDS.map((a) => {
            const n = catalog.products.filter((p) => p.ageBands.includes(a.id)).length;
            return (
              <li key={a.id}>
                <TLink href={`/shop?age=${a.id}`} className="group flex h-full flex-col rounded-[1.75rem] p-5 shadow-paper ring-1 ring-ink/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-6" style={{ backgroundColor: a.tint }}>
                  <span className="font-display text-[2.4rem] font-extrabold leading-none tracking-tight sm:text-[2.8rem]" style={{ color: `color-mix(in srgb, ${a.accent} 72%, #1b2742)` }}>
                    {a.short.replace(" yrs", "").replace(" yr", "")}
                  </span>
                  <span className="mt-1.5 font-display text-sm font-bold uppercase tracking-wider text-ink/85">{a.id === "0-1" ? "year" : "years"}</span>
                  <span className="mt-4 flex-1 text-[0.92rem] leading-snug text-ink/80">{COPY[a.id]}</span>
                  <span className="mt-4 text-sm font-bold">{n} toys →</span>
                </TLink>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
