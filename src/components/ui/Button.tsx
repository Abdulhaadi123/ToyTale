"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useFinePointer, useReducedMotion } from "@/hooks/useMediaQuery";
import { TLink } from "@/components/shell/Transition";

type Variant = "clay" | "ink" | "paper" | "mustard" | "ghost" | "ghost-light";
type Size = "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  clay: "bg-clay text-bone shadow-[0_6px_0_0_var(--color-clay-deep)] hover:shadow-[0_3px_0_0_var(--color-clay-deep)] hover:translate-y-[3px] active:translate-y-[6px] active:shadow-[0_0_0_0_var(--color-clay-deep)]",
  ink: "bg-ink text-bone shadow-[0_6px_0_0_var(--color-ink-deep)] hover:shadow-[0_3px_0_0_var(--color-ink-deep)] hover:translate-y-[3px] active:translate-y-[6px] active:shadow-[0_0_0_0_var(--color-ink-deep)]",
  paper:
    "bg-bone text-ink shadow-[0_6px_0_0_#d8c9a6] hover:shadow-[0_3px_0_0_#d8c9a6] hover:translate-y-[3px] active:translate-y-[6px] active:shadow-[0_0_0_0_#d8c9a6]",
  mustard:
    "bg-mustard text-ink shadow-[0_6px_0_0_#b07d1c] hover:shadow-[0_3px_0_0_#b07d1c] hover:translate-y-[3px] active:translate-y-[6px] active:shadow-[0_0_0_0_#b07d1c]",
  ghost:
    "text-ink ring-2 ring-ink/25 hover:bg-ink hover:text-bone hover:ring-ink",
  "ghost-light":
    "text-bone ring-2 ring-bone/35 hover:bg-bone hover:text-ink hover:ring-bone",
};

const SIZES: Record<Size, string> = {
  md: "h-12 px-6 text-[0.95rem]",
  lg: "h-14 px-8 text-base",
};

interface BaseProps {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  magnetic?: boolean;
  className?: string;
  children: string;
  "data-cursor"?: string;
}

type ButtonProps =
  | (BaseProps & { href: string; onClick?: never; type?: never; disabled?: never })
  | (BaseProps & {
      href?: undefined;
      onClick?: () => void;
      type?: "button" | "submit";
      disabled?: boolean;
    });

/**
 * A chunky, pressable "toy block" button with a rolling label and a little
 * magnetic pull toward the pointer on desktop.
 */
export function Button(props: ButtonProps) {
  const {
    variant = "clay",
    size = "md",
    icon,
    magnetic = true,
    className,
    children,
  } = props;
  const wrapRef = useRef<HTMLSpanElement>(null);
  const gsapRef = useRef<typeof import("gsap").gsap | null>(null);
  const fine = useFinePointer();
  const reduce = useReducedMotion();
  const canPull = magnetic && fine && !reduce;

  // GSAP is only fetched once a mouse actually comes near a button (it is usually cached by then).
  const onEnter = () => {
    if (!canPull || gsapRef.current) return;
    void import("@/lib/gsap").then((m) => {
      gsapRef.current = m.gsap;
    });
  };
  const onMove = (e: React.PointerEvent) => {
    const el = wrapRef.current;
    const gsap = gsapRef.current;
    if (!el || !canPull || !gsap) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) * 0.22;
    const y = (e.clientY - (r.top + r.height / 2)) * 0.28;
    gsap.to(el, { x, y, duration: 0.4, ease: "power3.out", overwrite: "auto" });
  };
  const onLeave = () => {
    if (!canPull || !gsapRef.current) return;
    gsapRef.current.to(wrapRef.current, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)" });
  };

  const classes = cn(
    "group relative inline-flex select-none items-center justify-center gap-2.5 rounded-full font-display font-bold tracking-tight transition-[box-shadow,transform,background-color,color] duration-300 disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className
  );

  const label = (
    <>
      <span className="relative block overflow-hidden">
        <span className="block transition-transform duration-500 ease-out-expo group-hover:-translate-y-[110%]">
          {children}
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-0 block translate-y-[110%] transition-transform duration-500 ease-out-expo group-hover:translate-y-0"
        >
          {children}
        </span>
      </span>
      {icon && (
        <span className="transition-transform duration-500 ease-spring group-hover:translate-x-1">
          {icon}
        </span>
      )}
    </>
  );

  return (
    <span
      ref={wrapRef}
      className="inline-block"
      onPointerEnter={onEnter}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {props.href !== undefined ? (
        <TLink
          href={props.href}
          className={classes}
          data-cursor={props["data-cursor"]}
        >
          {label}
        </TLink>
      ) : (
        <button
          type={props.type ?? "button"}
          onClick={props.onClick}
          disabled={props.disabled}
          className={classes}
          data-cursor={props["data-cursor"]}
        >
          {label}
        </button>
      )}
    </span>
  );
}
