"use client";

import type { ElementType, ReactNode } from "react";
import type { ProductSummary } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { useDragActions } from "./ToyBoxProvider";

/**
 * Wraps anything so it can be picked up and dropped on the cart chest.
 * Mouse/pen: drag. Touch: press and hold, then drag (so scrolling still works).
 * Every draggable also needs a visible AddButton for keyboards and screen readers.
 */
export function DraggableProduct({
  product,
  children,
  className,
  as,
  label = "Drag",
  disabled = false,
}: {
  product: ProductSummary;
  children: ReactNode;
  className?: string;
  as?: ElementType;
  label?: string;
  /** keep the wrapper (so layout and animations don't remount) but don't pick anything up */
  disabled?: boolean;
}) {
  const { beginDrag } = useDragActions();
  const Tag = as ?? "div";
  const off = disabled || product.stock <= 0 || !!product.variants;
  return (
    <Tag
      data-cursor={off ? undefined : label}
      data-toy-source
      className={cn("select-none [-webkit-touch-callout:none]", className)}
      onPointerDown={off ? undefined : (e: React.PointerEvent<HTMLElement>) => beginDrag(product, e, e.currentTarget)}
      onDragStart={(e: React.DragEvent) => e.preventDefault()}
    >
      {children}
    </Tag>
  );
}
