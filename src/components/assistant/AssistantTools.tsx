"use client";

import type { ReactNode } from "react";
import { ShoppingBag, Trash2, Volume2, VolumeX, X } from "lucide-react";

function Tool({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="relative grid h-8 w-8 place-items-center rounded-full bg-white/85 min-[400px]:h-9 min-[400px]:w-9 text-ink shadow-paper backdrop-blur transition-[transform,background-color,opacity] duration-300 ease-spring hover:scale-105 hover:bg-white active:scale-95 disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/**
 * The round buttons in the top corner of the panel (both views): her voice on or off (only when asked for), a new
 * chat, the cart, close. The caller's class decides where they sit.
 */
export function AssistantTools({
  className,
  muted = false,
  onToggleMute,
  canClear,
  cartCount,
  onClear,
  onCart,
  onClose,
}: {
  className: string;
  /** give `onToggleMute` to show the sound button */
  muted?: boolean;
  onToggleMute?: () => void;
  canClear: boolean;
  cartCount: number;
  onClear: () => void;
  onCart: () => void;
  onClose: () => void;
}) {
  return (
    <div className={className}>
      {onToggleMute && (
        <Tool label={muted ? "Let Tally talk" : "Stop Tally talking"} onClick={onToggleMute}>
          {muted ? <VolumeX className="h-[1.1rem] w-[1.1rem]" /> : <Volume2 className="h-[1.1rem] w-[1.1rem]" />}
        </Tool>
      )}
      <Tool label="Start a new chat" onClick={onClear} disabled={!canClear}>
        <Trash2 className="h-[1.05rem] w-[1.05rem]" />
      </Tool>
      <Tool label={cartCount > 0 ? `Open your cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : "Open your cart"} onClick={onCart}>
        <ShoppingBag className="h-[1.1rem] w-[1.1rem]" />
        {cartCount > 0 && (
          <span className="absolute -right-1 -top-1 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-clay px-1 font-display text-[0.65rem] font-extrabold text-bone ring-2 ring-white">
            {cartCount}
          </span>
        )}
      </Tool>
      <Tool label="Close Tally" onClick={onClose}>
        <X className="h-[1.15rem] w-[1.15rem]" />
      </Tool>
    </div>
  );
}
