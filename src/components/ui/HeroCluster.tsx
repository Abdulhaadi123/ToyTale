import Image from "next/image";
import { toyById } from "@/data/toys";
import { SHAPE_CLASS } from "@/lib/shapes";
import { cn } from "@/lib/cn";

/**
 * Where each shaped photo sits inside a square, as % of it. Chosen so the three
 * never touch (and leave air for the gentle bobbing): there are always gaps.
 */
const SPOTS = [
  { left: 0, top: 4, size: 50, rotate: "-rotate-6" },
  { left: 60, top: 12, size: 36, rotate: "rotate-6" },
  { left: 27, top: 60, size: 34, rotate: "-rotate-3" },
] as const;

/** Three shaped photos arranged as a loose collage. Decorative only. */
export function HeroCluster({ ids, className }: { ids: [string, string, string]; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none relative mx-auto aspect-square w-full max-w-[30rem]", className)}
    >
      {ids.map((id, i) => {
        const toy = toyById(id);
        if (!toy) return null;
        const s = SPOTS[i];
        return (
          <div
            key={id}
            className="absolute"
            style={{
              left: `${s.left}%`,
              top: `${s.top}%`,
              width: `${s.size}%`,
              height: `${s.size}%`,
              animation: `bob ${8 + i * 2}s ease-in-out ${-i * 2.5}s infinite`,
            }}
          >
            <div
              className={cn(
                "relative h-full w-full overflow-hidden border-[6px] border-bone shadow-lift",
                s.rotate,
                SHAPE_CLASS[toy.shape]
              )}
              style={{ backgroundColor: toy.tintHex }}
            >
              <Image
                src={toy.image}
                alt=""
                fill
                sizes="300px"
                loading={i === 0 ? "eager" : "lazy"}
                className="object-cover mix-blend-multiply"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
