"use client";

import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/cn";
import { scrollToTarget } from "@/lib/scroll";
import { useUIStore } from "@/store/useUIStore";
import { TLink } from "@/components/shell/Transition";

export const STORY_CHAPTERS = [
  "Enter the world of imagination",
  "Where the adventure begins",
  "Meet the characters",
  "The showroom",
  "Play beyond imagination",
  "The world behind the toys",
  "Your adventure starts here",
] as const;

/**
 * Chapter navigation for the story: a rail of dots down the right edge (a pill on small screens)
 * showing where you are, letting you jump to any chapter, and always offering a way back to the shop.
 */
export function StoryRail() {
  const chapter = useUIStore((s) => s.chapter);
  const current = chapter?.index ?? 0;
  const go = (n: number) => scrollToTarget(`#chapter-${n}`, { duration: 1.6 });

  return (
    <>
      <nav aria-label="Story chapters" className="fixed right-4 top-1/2 z-[52] hidden -translate-y-1/2 lg:block xl:right-7">
        <ol className="flex flex-col items-end gap-1.5 rounded-full bg-bone/80 px-2 py-3 shadow-paper ring-1 ring-ink/10 backdrop-blur-md">
          {STORY_CHAPTERS.map((label, i) => {
            const n = i + 1;
            const active = current === n;
            return (
              <li key={label} className="group relative">
                <button type="button" onClick={() => go(n)} aria-label={`Chapter ${n}: ${label}`} aria-current={active ? "step" : undefined} className="grid h-7 w-7 place-items-center rounded-full">
                  <span className={cn("block rounded-full transition-all duration-300", active ? "h-3.5 w-3.5 bg-clay" : "h-2.5 w-2.5 bg-ink/30 group-hover:bg-ink")} />
                </button>
                <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-full bg-ink px-3.5 py-1.5 font-display text-xs font-bold text-bone opacity-0 shadow-lift transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                  {n}. {label}
                </span>
              </li>
            );
          })}
          <li className="mt-1 border-t border-ink/10 pt-1.5">
            <TLink href="/shop" aria-label="Shop the toys" className="grid h-7 w-7 place-items-center rounded-full bg-ink text-bone transition-transform hover:scale-110">
              <ShoppingBag className="h-3.5 w-3.5" />
            </TLink>
          </li>
        </ol>
      </nav>

      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-[52] flex justify-center px-4 lg:hidden">
        <div className="pointer-events-auto flex max-w-full items-center gap-3 rounded-full bg-ink/92 py-2 pl-4 pr-2 text-bone shadow-lift backdrop-blur-md">
          <span className="min-w-0 truncate font-display text-xs font-bold">
            {chapter ? `${chapter.index}/${chapter.total} · ${chapter.label}` : "The ToyTale story"}
          </span>
          <TLink href="/shop" className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-mustard px-3.5 font-display text-xs font-extrabold text-ink">
            <ShoppingBag className="h-3.5 w-3.5" /> Shop
          </TLink>
        </div>
      </div>
    </>
  );
}
