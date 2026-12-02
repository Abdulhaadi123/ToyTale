"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { scrollToTarget } from "@/lib/scroll";
import { cn } from "@/lib/cn";
import { AGE_CHAPTERS, TOY_CATALOG, type AgeGroupId } from "@/data/toys";
import { Button } from "@/components/ui/Button";
import { ToyCard } from "@/components/ui/ToyCard";
import { TLink } from "@/components/shell/Transition";

type Sort = "story" | "price-asc" | "price-desc" | "name";

const SORTS: { id: Sort; label: string }[] = [
  { id: "story", label: "Story order" },
  { id: "price-asc", label: "Price ↑" },
  { id: "price-desc", label: "Price ↓" },
  { id: "name", label: "A–Z" },
];

/** The whole shelf: filter by chapter, sort, and drag anything into the Toy Box. */
export function ShelfClient() {
  const [filter, setFilter] = useState<"all" | AgeGroupId>("all");
  const [sort, setSort] = useState<Sort>("story");

  const list = useMemo(() => {
    const base = TOY_CATALOG.filter((t) => filter === "all" || t.ageGroup === filter);
    const sorted = [...base];
    if (sort === "price-asc") sorted.sort((a, b) => a.priceUSD - b.priceUSD);
    if (sort === "price-desc") sorted.sort((a, b) => b.priceUSD - a.priceUSD);
    if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [filter, sort]);

  const showChapter = (id: AgeGroupId) => {
    setFilter(id);
    scrollToTarget("#shelf-grid", { offset: -140, duration: 1.2 });
  };

  return (
    <>
      <div className="sticky top-[5.4rem] z-30 px-5 sm:px-10">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 rounded-full bg-bone/90 p-2 pl-3 shadow-paper ring-1 ring-ink/8 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by age">
            {[{ id: "all" as const, label: "All" }, ...AGE_CHAPTERS.map((c) => ({ id: c.id, label: `${c.id} · ${c.collection}` }))].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={cn(
                  "h-10 rounded-full px-4 font-display text-sm font-bold transition-colors",
                  filter === f.id ? "bg-ink text-bone" : "hover:bg-ink/8"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Sort">
            <span className="eyebrow hidden pr-1 text-ink-soft sm:inline">Sort</span>
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSort(s.id)}
                aria-pressed={sort === s.id}
                className={cn(
                  "h-10 rounded-full px-3.5 font-display text-sm font-bold transition-colors",
                  sort === s.id ? "bg-mustard text-ink" : "text-ink-soft hover:bg-ink/8"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div id="shelf-grid" className="mx-auto mt-14 max-w-[1500px] px-5 sm:px-10">
        <p className="mb-8 text-sm text-ink-soft" aria-live="polite">
          Showing {list.length} {list.length === 1 ? "toy" : "toys"}
          {filter !== "all" && " in this chapter"}.
        </p>
        <motion.div layout className="grid grid-cols-1 items-start gap-x-10 gap-y-20 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((toy, i) => (
              <motion.div
                key={toy.id}
                layout
                initial={{ opacity: 0, scale: 0.9, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 260, damping: 28, delay: i * 0.03 }}
              >
                <ToyCard toy={toy} priority={i < 3} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* three chapters of childhood */}
      <div className="mx-auto mt-40 max-w-[1500px] px-5 sm:px-10">
        <p className="eyebrow text-ink-soft" data-reveal>
          Three chapters of childhood
        </p>
        <h2 className="display-lg mt-4 max-w-[18ch]" data-reveal="lines">
          Shop the shelf by chapter.
        </h2>
        <div className="mt-14 space-y-6">
          {AGE_CHAPTERS.map((c, i) => {
            const toys = TOY_CATALOG.filter((t) => t.ageGroup === c.id);
            return (
              <section
                key={c.id}
                className="sticky grid gap-8 rounded-[2.8rem] p-7 shadow-lift sm:p-12 lg:grid-cols-[1.2fr_1fr]"
                style={{ top: `${6.5 + i * 1.2}rem`, backgroundColor: c.tintHex }}
              >
                <div>
                  <p className="eyebrow text-ink/65">
                    Chapter {c.number} · {c.kicker}
                  </p>
                  <h3 className="display-xl mt-3" style={{ fontSize: "clamp(2.6rem, 6vw, 5.6rem)" }}>
                    {c.collection}
                  </h3>
                  <p className="story-voice mt-3 text-[1.7rem] leading-tight">{c.title}</p>
                  <p className="mt-4 max-w-lg text-ink/80">{c.description}</p>
                  <div className="mt-6">
                    <Button variant="ink" onClick={() => showChapter(c.id)}>
                      {`Show only ${c.collection}`}
                    </Button>
                  </div>
                </div>
                <ul className="flex flex-wrap items-center gap-4 lg:justify-end">
                  {toys.map((t) => (
                    <li key={t.id}>
                      <TLink
                        href={`/toys/${t.slug}`}
                        className="group block w-36 rounded-3xl bg-bone/70 p-3 text-center transition-transform duration-300 ease-spring hover:-translate-y-1"
                      >
                        <span className="font-display text-xl font-extrabold">{t.character.name}</span>
                        <span className="story-voice block text-lg leading-tight text-ink-soft">{t.tagline}</span>
                      </TLink>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
