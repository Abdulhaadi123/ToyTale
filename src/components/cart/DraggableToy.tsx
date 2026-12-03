"use client";

import type { ElementType, ReactNode } from "react";
import type { ToyProduct } from "@/data/toys";
import { cn } from "@/lib/cn";
import { useDragActions } from "./ToyBoxProvider";

/**
 * Wraps anything so it can be picked up and dropped into the Toy Box.
 * Mouse/pen: drag. Touch: press and hold, then drag (so scrolling still works).
 * Every draggable also needs a visible AddButton for keyboards and screen readers.
 */
export function DraggableToy({
  toy,
  children,
  className,
  as,
  label = "Drag",
  disabled = false,
}: {
  toy: ToyProduct;
  children: ReactNode;
  className?: string;
  as?: ElementType;
  label?: string;
  /** keep the wrapper (so layout and animations don't remount) but don't pick anything up */
  disabled?: boolean;
}) {
  const { beginDrag } = useDragActions();
  const Tag = as ?? "div";
  return (
    <Tag
      data-cursor={disabled ? undefined : label}
      data-toy-source
      className={cn("select-none [-webkit-touch-callout:none]", className)}
      onPointerDown={
        disabled
          ? undefined
          : (e: React.PointerEvent<HTMLElement>) => beginDrag(toy, e, e.currentTarget)
      }
      onDragStart={(e: React.DragEvent) => e.preventDefault()}
    >
      {children}
    </Tag>
  );
}
