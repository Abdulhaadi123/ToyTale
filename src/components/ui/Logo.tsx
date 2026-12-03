import { cn } from "@/lib/cn";

/**
 * The ToyTale mark: a tiny stacking toy — sage block, clay arch, mustard ball.
 * Each piece carries `data-shape` so the loader can drop them in one by one.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 44"
      className={cn("h-9 w-auto overflow-visible", className)}
      fill="none"
      aria-hidden="true"
    >
      <rect data-shape x="4" y="33" width="32" height="10" rx="3.5" fill="#8aab94" />
      <path
        data-shape
        d="M10 34V23a10 10 0 0 1 20 0v11z"
        fill="#c8553d"
      />
      <circle data-shape cx="20" cy="9" r="6.5" fill="#e3a53b" />
    </svg>
  );
}

export function Wordmark({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span
      className={cn(
        "font-display text-[1.45rem] font-extrabold leading-none tracking-tight",
        className
      )}
      style={{ fontStretch: "88%", ...style }}
    >
      Toy<span className="text-clay">T</span>ale
    </span>
  );
}
