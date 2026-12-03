import Image from "next/image";
import type { ToyProduct } from "@/data/toys";
import { cn } from "@/lib/cn";
import { closeUpTransform, fitTransform } from "@/lib/product";
import { StageShape } from "./StageShape";

interface ProductMediaProps {
  toy: ToyProduct;
  sizes: string;
  /** load right away (above the fold) */
  eager?: boolean;
  className?: string;
  /** scale the photo a little on hover of an ancestor with `group/media` */
  hoverZoom?: boolean;
  /** extra zoom on top of the toy's own framing */
  extraZoom?: number;
  /** scale of the pale backdrop shape (1 = default) */
  shapeScale?: number;
  /** show a detail of the photo instead of the whole toy: a point (x / y in %) and a zoom */
  closeUp?: { x: number; y: number; zoom: number };
  /** replaces the default description for screen readers */
  alt?: string;
}

/**
 * The one place a product photograph is framed: the toy's own colour as the
 * stage, a soft pale silhouette behind it, and the studio photo multiplied on
 * top so its cream backdrop melts into the stage. Square, always.
 */
export function ProductMedia({
  toy,
  sizes,
  eager = false,
  className,
  hoverZoom = false,
  extraZoom = 1,
  shapeScale = 1,
  closeUp,
  alt,
}: ProductMediaProps) {
  return (
    <div
      className={cn("relative isolate aspect-square w-full overflow-hidden", className)}
      style={{ backgroundColor: toy.tintHex }}
    >
      {!closeUp && <StageShape toy={toy} scale={shapeScale} />}
      {/* The blend sits on this plain wrapper (no transform or opacity of its own), so the
          photo's cream backdrop always multiplies into the stage colour behind it. */}
      <div className="absolute inset-0 mix-blend-multiply">
        <Image
          src={toy.image}
          alt={alt ?? `${toy.name}, a wooden toy for ages ${toy.ageLabel}`}
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          draggable={false}
          className={cn(
            "pointer-events-none object-cover transition-[scale] duration-[900ms] ease-out-expo",
            hoverZoom && "group-hover/media:scale-[1.045]"
          )}
          style={{
            transform: closeUp
              ? closeUpTransform(closeUp.x, closeUp.y, closeUp.zoom)
              : fitTransform(toy.focus, extraZoom),
          }}
        />
      </div>
    </div>
  );
}
