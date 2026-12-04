import Image from "next/image";
import type { ProductSummary } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { closeUpTransform, fitTransform } from "@/lib/product";
import { ProductArt, type Palette } from "./art";
import { StageShape } from "./StageShape";

type MediaProduct = Pick<ProductSummary, "name" | "ageLabel" | "media" | "tint" | "shape">;

interface ProductMediaProps {
  product: MediaProduct;
  sizes: string;
  /** load right away (above the fold) */
  eager?: boolean;
  className?: string;
  /** scale the picture a little on hover of an ancestor with `group/media` */
  hoverZoom?: boolean;
  /** extra zoom on top of the product's own framing */
  extraZoom?: number;
  /** scale of the pale backdrop shape (1 = default) */
  shapeScale?: number;
  /** show a detail instead of the whole product: a point (x / y in %) and a zoom */
  closeUp?: { x: number; y: number; zoom: number };
  /** replaces the default description for screen readers */
  alt?: string;
  /** draw an illustrated product in different colours (a chosen variant) */
  palette?: Palette;
  /** hide the pale silhouette (used by tiny thumbnails) */
  plain?: boolean;
}

/**
 * The one place a product picture is framed: the product's own colour as the
 * stage, a soft pale silhouette behind it, then either the studio photo
 * (multiplied so its cream backdrop melts into the stage) or the illustration.
 * Square, always.
 */
export function ProductMedia({
  product,
  sizes,
  eager = false,
  className,
  hoverZoom = false,
  extraZoom = 1,
  shapeScale = 1,
  closeUp,
  alt,
  palette,
  plain = false,
}: ProductMediaProps) {
  const m = product.media;
  const description = alt ?? `${product.name}, a toy for ages ${product.ageLabel}`;
  return (
    <div
      className={cn("relative isolate aspect-square w-full overflow-hidden", className)}
      style={{ backgroundColor: product.tint }}
    >
      {!plain && !(closeUp && m.kind === "photo") && (
        <StageShape shape={product.shape} tint={product.tint} scale={shapeScale} />
      )}
      {m.kind === "photo" ? (
        // The blend sits on this plain wrapper (no transform or opacity of its own), so the
        // photo's cream backdrop always multiplies into the stage colour behind it.
        <div className="absolute inset-0 mix-blend-multiply">
          <Image
            src={m.src}
            alt={description}
            fill
            sizes={sizes}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : "auto"}
            unoptimized={m.svg}
            draggable={false}
            className={cn(
              "pointer-events-none object-cover transition-[scale] duration-[900ms] ease-out-expo",
              hoverZoom && "group-hover/media:scale-[1.045]"
            )}
            style={{
              transform: closeUp ? closeUpTransform(closeUp.x, closeUp.y, closeUp.zoom) : fitTransform(m.focus, extraZoom),
            }}
          />
        </div>
      ) : (
        <div
          className={cn(
            "absolute inset-0 p-[9%] transition-transform duration-[900ms] ease-out-expo",
            hoverZoom && "group-hover/media:scale-[1.05]"
          )}
          style={extraZoom !== 1 ? { scale: extraZoom } : undefined}
        >
          <ProductArt
            art={m.art}
            palette={palette ?? m.palette}
            label={m.label}
            zoom={closeUp ? { x: closeUp.x * 2, y: closeUp.y * 2, z: closeUp.zoom } : undefined}
            title={description}
          />
        </div>
      )}
    </div>
  );
}
