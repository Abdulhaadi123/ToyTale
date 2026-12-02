import { cn } from "@/lib/cn";

type ArrowDir = "down-right" | "down-left" | "up-right" | "up-left" | "right" | "left";

const ROT: Record<ArrowDir, string> = {
  "down-right": "",
  "down-left": "scale-x-[-1]",
  "up-right": "scale-y-[-1]",
  "up-left": "scale-[-1]",
  right: "-rotate-45",
  left: "rotate-[225deg]",
};

/** Hand-drawn curly arrow; the stroke draws itself when revealed (data-draw). */
export function HandArrow({
  dir = "down-right",
  className,
}: {
  dir?: ArrowDir;
  className?: string;
}) {
  return (
    <svg
      data-draw
      viewBox="0 0 90 70"
      className={cn("h-14 w-[4.5rem] overflow-visible", ROT[dir], className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 8C34 2 66 14 72 52" />
      <path d="M58 42 72 54 84 38" />
    </svg>
  );
}

/** A scribbled margin note in the handwriting face, optionally with an arrow. */
export function HandNote({
  children,
  arrow,
  className,
  arrowClassName,
}: {
  children: React.ReactNode;
  arrow?: ArrowDir;
  className?: string;
  arrowClassName?: string;
}) {
  return (
    <span className={cn("hand inline-flex flex-col text-[1.7rem] text-clay-deep", className)}>
      <span className="-rotate-3">{children}</span>
      {arrow && <HandArrow dir={arrow} className={arrowClassName} />}
    </span>
  );
}
