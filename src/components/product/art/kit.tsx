import type { ReactNode } from "react";
import type { Palette } from "./kinds";

export interface ArtProps {
  c: Palette;
  /** unique id prefix so gradients never clash between several drawings on one page */
  u: string;
  /** a short variant name, e.g. "crawler" for the rc drawing */
  label?: string;
}
export type Draw = (p: ArtProps) => ReactNode;

export const INK = "#1b2742";
export const CREAM = "#fbf7ee";
export const SKIN = "#f0c9a4";

export const wood = (u: string) => `url(#${u}w)`;
export const woodD = (u: string) => `url(#${u}d)`;
export const gloss = (u: string) => `url(#${u}g)`;

/** Gradients shared by every drawing (wood, darker wood, a soft top highlight). */
export function Defs({ u }: { u: string }) {
  return (
    <defs>
      <linearGradient id={`${u}w`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#efd0a8" />
        <stop offset="1" stopColor="#cfa06c" />
      </linearGradient>
      <linearGradient id={`${u}d`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d9ab74" />
        <stop offset="1" stopColor="#b9854d" />
      </linearGradient>
      <linearGradient id={`${u}g`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".55" />
        <stop offset=".6" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}

export function Ground({ w = 66, y = 178 }: { w?: number; y?: number }) {
  return <ellipse cx="100" cy={y} rx={w} ry="6.5" fill={INK} opacity=".1" />;
}

/** A rounded block with a soft highlight along the top. */
export function Slab({
  x, y, w, h, r = 6, fill, u,
}: { x: number; y: number; w: number; h: number; r?: number; fill: string; u: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={gloss(u)} />
    </g>
  );
}

/** A sphere-ish disc with a highlight. */
export function Orb({ x, y, r, fill, u }: { x: number; y: number; r: number; fill: string; u: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} />
      <circle cx={x} cy={y} r={r} fill={gloss(u)} />
    </g>
  );
}

export function Wheel({ x, y, r = 10, hub = CREAM }: { x: number; y: number; r?: number; hub?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={INK} />
      <circle cx={x} cy={y} r={r * 0.46} fill={hub} />
    </g>
  );
}

export function starPoints(x: number, y: number, r: number, inner = 0.45): string {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * inner;
    return `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`;
  }).join(" ");
}

export function Star({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return <polygon points={starPoints(x, y, r)} fill={fill} />;
}

/** Wooden gear: a dashed thick ring makes the teeth. */
export function Gear({
  x, y, r, fill, spin = 0,
}: { x: number; y: number; r: number; fill: string; spin?: number }) {
  const teeth = Math.round(r / 3.2);
  const circ = 2 * Math.PI * (r + 2);
  return (
    <g transform={`rotate(${spin} ${x} ${y})`}>
      <circle
        cx={x} cy={y} r={r + 2} fill="none" stroke={fill}
        strokeWidth={8} strokeDasharray={`${circ / (teeth * 2)} ${circ / (teeth * 2)}`}
      />
      <circle cx={x} cy={y} r={r} fill={fill} />
      <circle cx={x} cy={y} r={r * 0.52} fill={CREAM} opacity=".55" />
      <circle cx={x} cy={y} r={r * 0.2} fill={INK} opacity=".55" />
    </g>
  );
}
