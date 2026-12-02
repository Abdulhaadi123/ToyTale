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
}: {
  toy: ToyProduct;
  children: ReactNode;
  className?: string;
  as?: ElementType;
  label?: string;
}) {
  const { beginDrag } = useDragActions();
  const Tag = as ?? "div";
  return (
    <Tag
      data-cursor={label}
      data-toy-source
      className={cn("select-none [-webkit-touch-callout:none]", className)}
      onPointerDown={(e: React.PointerEvent<HTMLElement>) =>
        beginDrag(toy, e, e.currentTarget)
      }
      onDragStart={(e: React.DragEvent) => e.preventDefault()}
    >
      {children}
    </Tag>
  );
}
