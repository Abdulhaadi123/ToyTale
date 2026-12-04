import { cn } from "@/lib/cn";

/** Five stars, filled to the exact rating. One element (see `.stars` in globals.css); reads as one image to screen readers. */
export function RatingStars({
  value,
  count,
  size = 14,
  showValue = true,
  className,
}: {
  value: number;
  count?: number;
  size?: number;
  showValue?: boolean;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-sm", className)}
      role="img"
      aria-label={count === 0 ? "No reviews yet" : `Rated ${value.toFixed(1)} out of 5${count !== undefined ? ` from ${count} reviews` : ""}`}
    >
      <span aria-hidden="true" className="stars" style={{ ["--s" as string]: `${size}px`, ["--pct" as string]: `${pct}%` }} />
      {count === 0 ? (
        <span aria-hidden="true" className="text-ink-soft">
          No reviews yet
        </span>
      ) : (
        <>
          {showValue && (
            <span aria-hidden="true" className="font-semibold tabular-nums text-ink">
              {value.toFixed(1)}
            </span>
          )}
          {count !== undefined && (
            <span aria-hidden="true" className="text-ink-soft tabular-nums">
              ({count})
            </span>
          )}
        </>
      )}
    </span>
  );
}
