import Image from "next/image";
import { toyById } from "@/data/toys";
import { SHAPE_CLASS } from "@/lib/shapes";
import { cn } from "@/lib/cn";

const SPOTS = [
  "right-[20%] top-[2%] w-60 -rotate-6 xl:w-72",
  "right-[1%] top-[30%] w-44 rotate-6 xl:w-52",
  "right-[26%] top-[56%] w-36 -rotate-3 xl:w-44",
];

/** Three shaped photos drifting on the right of a page opener. Decorative only. */
export function HeroCluster({ ids, className }: { ids: [string, string, string]; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-y-0 right-0 hidden w-[44%] lg:block", className)}
    >
      {ids.map((id, i) => {
        const toy = toyById(id);
        if (!toy) return null;
        return (
          <div
            key={id}
            className={cn("absolute aspect-square", SPOTS[i])}
            style={{ animation: `bob ${8 + i * 2}s ease-in-out ${-i * 2.5}s infinite` }}
          >
            <div
              className={cn("relative h-full w-full overflow-hidden border-[6px] border-bone shadow-lift", SHAPE_CLASS[toy.shape])}
              style={{ backgroundColor: toy.tintHex }}
            >
              <Image src={toy.image} alt="" fill sizes="300px" priority={i === 0} className="object-cover mix-blend-multiply" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
