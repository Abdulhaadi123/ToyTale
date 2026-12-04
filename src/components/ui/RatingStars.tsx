import { Star } from "lucide-react";
import { cn } from "@/lib/cn";

/** Five stars, filled to the exact rating. Reads as one image to screen readers. */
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
  const stars = (cls: string) =>
    Array.from({ length: 5 }, (_, i) => <Star key={i} width={size} height={size} className={cn("shrink-0 fill-current", cls)} strokeWidth={0} />);
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-sm", className)}
      role="img"
      aria-label={count === 0 ? "No reviews yet" : `Rated ${value.toFixed(1)} out of 5${count !== undefined ? ` from ${count} reviews` : ""}`}
    >
      <span className="relative inline-flex" aria-hidden="true">
        <span className="flex text-ink/15">{stars("")}</span>
        <span className="absolute inset-y-0 left-0 flex overflow-hidden text-mustard" style={{ width: `${pct}%` }}>
          {stars("")}
        </span>
      </span>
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
