"use client";

import { Plus } from "lucide-react";
import type { ToyProduct } from "@/data/toys";
import { cn } from "@/lib/cn";
import { useDragActions } from "./ToyBoxProvider";

/** Accessible, tappable alternative to dragging. Flies the toy into the box. */
export function AddButton({
  toy,
  variant = "round",
  tone = "dark",
  label = "Add to box",
  from,
  className,
}: {
  toy: ToyProduct;
  variant?: "round" | "pill";
  /** "light" for use on dark backgrounds */
  tone?: "dark" | "light";
  /** visible text of the pill */
  label?: string;
  /** the element the toy should fly out of (defaults to the nearest draggable photo, else this button) */
  from?: () => HTMLElement | null;
  className?: string;
}) {
  const palette = tone === "light" ? "bg-bone text-ink" : "bg-ink text-bone";
  const { quickAdd } = useDragActions();
  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const source =
      from?.() ?? e.currentTarget.closest<HTMLElement>("[data-toy-source]") ?? e.currentTarget;
    quickAdd(toy, source);
  };

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Add ${toy.name} to your Toy Box`}
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-full px-5 font-display text-sm font-bold transition-transform duration-300 ease-spring hover:scale-105 active:scale-95",
          palette,
          className
        )}
      >
        <Plus className="h-4 w-4" strokeWidth={3} />
        {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Add ${toy.name} to your Toy Box`}
      className={cn(
        "grid h-11 w-11 place-items-center rounded-full transition-transform duration-300 ease-spring hover:scale-110 hover:rotate-90 active:scale-90",
        palette,
        className
      )}
    >
      <Plus className="h-5 w-5" strokeWidth={3} />
    </button>
  );
}
