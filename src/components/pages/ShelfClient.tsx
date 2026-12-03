"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { scrollToTarget } from "@/lib/scroll";
import { cn } from "@/lib/cn";
import { AGE_CHAPTERS, TOY_CATALOG, type AgeGroupId } from "@/data/toys";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { ProductCard } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TLink } from "@/components/shell/Transition";

type Sort = "story" | "price-asc" | "price-desc" | "name";

const SORTS: { id: Sort; label: string }[] = [
  { id: "story", label: "Story order" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name", label: "Name: A to Z" },
];

/** The whole shelf: filter by chapter, sort, look closer, and drag anything into the Toy Box. */
export function ShelfClient() {
  const [filter, setFilter] = useState<"all" | AgeGroupId>("all");
  const [sort, setSort] = useState<Sort>("story");
  const reduce = useReducedMotion();

  const list = useMemo(() => {
    const base = TOY_CATALOG.filter((t) => filter === "all" || t.ageGroup === filter);
    const sorted = [...base];
    if (sort === "price-asc") sorted.sort((a, b) => a.priceUSD - b.priceUSD);
    if (sort === "price-desc") sorted.sort((a, b) => b.priceUSD - a.priceUSD);
    if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [filter, sort]);
  const ids = useMemo(() => list.map((t) => t.id), [list]);

  const filters = [
    { id: "all" as const, label: "All toys", ages: "", n: TOY_CATALOG.length },
    ...AGE_CHAPTERS.map((c) => ({
      id: c.id,
      label: c.collection.replace(/^The /, ""),
      ages: c.id,
      n: TOY_CATALOG.filter((t) => t.ageGroup === c.id).length,
    })),
  ];

  const showChapter = (id: AgeGroupId) => {
    setFilter(id);
    scrollToTarget("#shelf-grid", { offset: -160, duration: 1.2 });
  };

  return (
    <>
      {/* -------------------------------------------------------------- toolbar */}
      <div className="page-container">
        <div className="flex flex-col gap-3 rounded-[1.75rem] bg-bone p-2.5 shadow-paper ring-1 ring-ink/8 sm:flex-row sm:items-center sm:justify-between sm:rounded-full sm:pl-3">
          <div
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto"
            role="group"
            aria-label="Show toys for an age"
          >
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={cn(
                  "flex h-11 shrink-0 items-center gap-2.5 rounded-full pl-5 pr-3 font-display text-sm font-bold transition-colors duration-300",
                  filter === f.id ? "bg-ink text-bone" : "hover:bg-ink/8"
                )}
              >
                <span>
                  {f.label}
                  {f.ages && <span className="ml-1.5 font-medium opacity-60">{f.ages}</span>}
                </span>
                <span
                  className={cn(
                    "grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs",
                    filter === f.id ? "bg-mustard text-ink" : "bg-ink/10"
                  )}
                >
                  {f.n}
                </span>
              </button>
            ))}
          </div>

          <label className="relative flex shrink-0 items-center">
            <span className="sr-only">Sort the shelf</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-11 w-full cursor-pointer appearance-none rounded-full bg-ink/8 pl-5 pr-11 font-display text-sm font-bold outline-offset-2 transition-colors hover:bg-ink/12 sm:w-auto"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 h-4 w-4" />
          </label>
        </div>
      </div>

      {/* ----------------------------------------------------------------- grid */}
      <div id="shelf-grid" className="page-container mt-16 sm:mt-20">
        <div className="mb-12 flex items-center justify-between gap-4">
          <p className="text-[0.95rem] text-ink-soft" aria-live="polite">
            Showing {list.length} {list.length === 1 ? "toy" : "toys"}
            {filter !== "all" && ` in ${AGE_CHAPTERS.find((c) => c.id === filter)?.collection}`}
          </p>
          {filter !== "all" && (
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="font-display text-sm font-bold underline underline-offset-4"
            >
              Show all six
            </button>
          )}
        </div>

        <motion.div
          layout={!reduce}
          className="grid grid-cols-1 gap-x-8 gap-y-20 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-24"
        >
          <AnimatePresence mode="popLayout">
            {list.map((toy, i) => (
              <motion.div
                key={toy.id}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, scale: 0.94, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                transition={{ type: "spring", stiffness: 260, damping: 30, delay: reduce ? 0 : i * 0.04 }}
              >
                <ProductCard toy={toy} list={ids} eager={i < 3} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* ------------------------------------------------- three chapters of childhood */}
      <div className="page-container section-pt">
        <SectionHeader
          eyebrow="Three chapters of childhood"
          title="Shop the shelf by chapter."
          size="lg"
          titleClassName="max-w-[20ch]"
        />
        <div className="mt-16 grid gap-6 lg:grid-cols-3 lg:gap-8" data-reveal="stagger">
          {AGE_CHAPTERS.map((c) => {
            const toys = TOY_CATALOG.filter((t) => t.ageGroup === c.id);
            return (
              <article
                key={c.id}
                className="flex flex-col rounded-[2.4rem] p-8 shadow-paper sm:p-10"
                style={{ backgroundColor: c.tintHex }}
              >
                <p className="eyebrow text-ink/70">
                  Chapter {c.number} · Ages {c.id}
                </p>
                <h3 className="display-lg mt-6">{c.collection}</h3>
                <p className="lead-sm mt-4 text-ink/80">{c.title}</p>
                <p className="body mt-5 max-w-[42ch] text-ink/80">{c.description}</p>

                <ul className="mt-9 flex flex-wrap gap-x-5 gap-y-4">
                  {toys.map((t) => (
                    <li key={t.id}>
                      <TLink href={`/toys/${t.slug}`} className="group flex items-center gap-3">
                        <span
                          className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-2xl ring-2 ring-bone/80"
                          style={{ backgroundColor: t.tintHex }}
                        >
                          <Image
                            src={t.image}
                            alt=""
                            fill
                            sizes="56px"
                            className="object-cover mix-blend-multiply"
                          />
                        </span>
                        <span className="font-display font-bold leading-tight underline-offset-4 group-hover:underline">
                          {t.character.name}
                        </span>
                      </TLink>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-10">
                  <Button variant="ink" onClick={() => showChapter(c.id)}>
                    {`Show only ${c.collection}`}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </>
  );
}
