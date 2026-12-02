import { cn } from "@/lib/cn";
import { SHAPE_CYCLE, ShapeGlyph } from "./Shapes";

interface MarqueeProps {
  items: string[];
  className?: string;
  itemClassName?: string;
  /** seconds for one full loop */
  duration?: number;
  /** colour classes cycled across the separator shapes */
  shapeClasses?: string[];
}

/** Endless strip of big type, separated by toy-shape glyphs. */
export function Marquee({
  items,
  className,
  itemClassName,
  duration = 42,
  shapeClasses = ["text-clay", "text-mustard", "text-sage-deep", "text-sky-deep"],
}: MarqueeProps) {
  const row = (hidden: boolean) => (
    <div
      className="flex shrink-0 items-center"
      aria-hidden={hidden ? true : undefined}
    >
      {items.map((text, i) => (
        <span key={`${text}-${i}`} className={cn("flex items-center", itemClassName)}>
          <span>{text}</span>
          <ShapeGlyph
            kind={SHAPE_CYCLE[i % SHAPE_CYCLE.length]}
            className={cn("mx-[0.55em] text-[0.55em]", shapeClasses[i % shapeClasses.length])}
          />
        </span>
      ))}
    </div>
  );

  return (
    <div
      className={cn("marquee overflow-hidden whitespace-nowrap", className)}
      style={{ ["--marquee-duration" as string]: `${duration}s` }}
    >
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
