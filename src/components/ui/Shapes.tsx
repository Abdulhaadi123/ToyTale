import { cn } from "@/lib/cn";

export type ShapeKind = "arch" | "circle" | "square" | "triangle" | "star";

/** Montessori shape glyphs used as bullets, separators and decoration. */
export function ShapeGlyph({
  kind,
  className,
}: {
  kind: ShapeKind;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-[1em] w-[1em] shrink-0", className)}
      fill="currentColor"
      aria-hidden="true"
    >
      {kind === "arch" && <path d="M3 21V12a9 9 0 0 1 18 0v9z" />}
      {kind === "circle" && <circle cx="12" cy="12" r="9" />}
      {kind === "square" && <rect x="3" y="3" width="18" height="18" rx="3" />}
      {kind === "triangle" && <path d="M12 3 22 21H2z" strokeLinejoin="round" />}
      {kind === "star" && (
        <path d="m12 2 2.9 6.6 7.1.7-5.4 4.8 1.6 7L12 17.4 5.8 21l1.6-7L2 9.3l7.1-.7z" />
      )}
    </svg>
  );
}

export const SHAPE_CYCLE: ShapeKind[] = ["arch", "circle", "square", "triangle", "star"];
