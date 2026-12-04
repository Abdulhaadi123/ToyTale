import type { ReactNode } from "react";
import type { ArtKind } from "./kinds";
import {
  CREAM, INK, SKIN, Ground, Slab, Wheel,
  gloss, wood, woodD,
  type ArtProps, type Draw,
} from "./kit";

const FONT = 'var(--font-display), system-ui, sans-serif';

function Spiky({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const circ = 2 * Math.PI * (r + 2);
  const n = Math.max(10, Math.round(r / 1.7));
  return (
    <g>
      <circle cx={x} cy={y} r={r + 2} fill="none" stroke={fill} strokeWidth={7} strokeLinecap="round" strokeDasharray={`0.1 ${circ / n}`} />
      <circle cx={x} cy={y} r={r} fill={fill} />
      <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.3} fill="#fff" opacity=".35" />
    </g>
  );
}

function Hero({ x, y, s, fill, u }: { x: number; y: number; s: number; fill: string; u: string }) {
  return (
    <g>
      <rect x={x - 13 * s} y={y - 24 * s} width={26 * s} height={34 * s} rx={7 * s} fill={fill} />
      <rect x={x - 13 * s} y={y - 24 * s} width={26 * s} height={34 * s} rx={7 * s} fill={gloss(u)} />
      <rect x={x - 22 * s} y={y - 20 * s} width={9 * s} height={22 * s} rx={4.5 * s} fill={fill} />
      <rect x={x + 13 * s} y={y - 20 * s} width={9 * s} height={22 * s} rx={4.5 * s} fill={fill} />
      <rect x={x - 11 * s} y={y + 8 * s} width={10 * s} height={22 * s} rx={4 * s} fill={CREAM} />
      <rect x={x + 1 * s} y={y + 8 * s} width={10 * s} height={22 * s} rx={4 * s} fill={CREAM} />
      <circle cx={x} cy={y - 40 * s} r={19 * s} fill={CREAM} />
      <ellipse cx={x} cy={y - 40 * s} rx={13 * s} ry={10 * s} fill={INK} />
      <ellipse cx={x - 4 * s} cy={y - 43 * s} rx={3.6 * s} ry={2.4 * s} fill="#8fd0ee" />
      <circle cx={x} cy={y - 8 * s} r={4 * s} fill={CREAM} opacity=".8" />
    </g>
  );
}

function Jar({ x, y, w, h, fill, u }: { x: number; y: number; w: number; h: number; fill: string; u: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={11} fill={fill} opacity=".3" stroke={INK} strokeOpacity=".22" strokeWidth={2} />
      <rect x={x + 2} y={y + h * 0.4} width={w - 4} height={h * 0.6 - 2} rx={9} fill={fill} opacity=".7" />
      {[[0.3, 0.55], [0.6, 0.72], [0.45, 0.85], [0.75, 0.6], [0.25, 0.8], [0.55, 0.5]].map(([a, b], i) => (
        <circle key={i} cx={x + w * a} cy={y + h * b} r={2.2} fill="#fff" opacity=".9" />
      ))}
      <rect x={x + 3} y={y - 11} width={w - 6} height={13} rx={4} fill={wood(u)} />
    </g>
  );
}

function Peek({ kind, c, u }: { kind?: string; c: ArtProps["c"]; u: string }): ReactNode {
  switch (kind) {
    case "sci":
      return (
        <g>
          <path d="M88 76 h14 v18 l16 28 H72 l16 -28z" fill="#dff1fb" stroke={INK} strokeOpacity=".3" strokeWidth={2} />
          <path d="M80 112 l8 -12 h14 l8 12 l4 10 H76z" fill={c.a} />
        </g>
      );
    case "build":
      return (
        <g>
          <Slab x={66} y={92} w={28} h={28} r={4} fill={c.a} u={u} />
          <Slab x={104} y={80} w={28} h={40} r={4} fill={c.c} u={u} />
          <Slab x={80} y={66} w={24} h={26} r={4} fill={c.b} u={u} />
        </g>
      );
    case "art":
      return (
        <g>
          {[[70, c.a], [92, c.b], [114, c.c]].map(([x, f]) => (
            <g key={x as number}><rect x={(x as number) - 7} y={72} width={14} height={48} rx={3} fill={f as string} /><polygon points={`${(x as number) - 7},72 ${x},56 ${(x as number) + 7},72`} fill={f as string} /></g>
          ))}
        </g>
      );
    case "wood":
      return (
        <g>
          <Slab x={70} y={92} w={30} h={30} r={4} fill={wood(u)} u={u} />
          <circle cx={118} cy={104} r={17} fill={c.a} />
          <polygon points="86,92 100,66 114,92" fill={c.b} />
        </g>
      );
    default:
      return (
        <g>
          <circle cx={100} cy={92} r={24} fill={c.c} />
          <circle cx={100} cy={92} r={9} fill={CREAM} />
          <rect x={96} y={112} width={8} height={14} rx={4} fill={wood(u)} />
        </g>
      );
  }
}

export const setC: Partial<Record<ArtKind, Draw>> = {
  easel: ({ c, u }) => (
    <g>
      <Ground w={64} />
      <line x1={100} y1={32} x2={54} y2={176} stroke={woodD(u)} strokeWidth={8} strokeLinecap="round" />
      <line x1={100} y1={32} x2={146} y2={176} stroke={woodD(u)} strokeWidth={8} strokeLinecap="round" />
      <line x1={100} y1={60} x2={100} y2={174} stroke={wood(u)} strokeWidth={7} strokeLinecap="round" />
      <rect x={54} y={44} width={92} height={94} rx={5} fill={CREAM} stroke={woodD(u)} strokeWidth={5} />
      <rect x={61} y={51} width={78} height={80} fill={c.b} opacity=".5" />
      <path d="M61 120 q20 -28 40 -6 q18 -22 38 8 v9 H61z" fill={c.c} />
      <circle cx={120} cy={72} r={11} fill={c.a} />
      <Slab x={48} y={136} w={104} h={9} r={4} fill={wood(u)} u={u} />
      <ellipse cx={148} cy={166} rx={22} ry={11} fill={wood(u)} />
      {[[138, 164, c.a], [150, 168, c.b], [158, 160, c.c]].map(([x, y, f], i) => <circle key={i} cx={x as number} cy={y as number} r={4.4} fill={f as string} />)}
      <line x1={160} y1={150} x2={178} y2={124} stroke={woodD(u)} strokeWidth={5} strokeLinecap="round" />
      <line x1={176} y1={127} x2={180} y2={120} stroke={c.a} strokeWidth={6} strokeLinecap="round" />
    </g>
  ),

  crayons: ({ c, u }) => {
    const cols = [c.a, c.b, c.c, "#f2b632", "#5fb39a"];
    return (
      <g>
        <Ground w={60} />
        {[-30, -15, 0, 15, 30].map((rot, i) => (
          <g key={i} transform={`rotate(${rot} 100 176)`}>
            <rect x={92} y={58} width={16} height={104} rx={3} fill={cols[i]} />
            <rect x={92} y={58} width={16} height={104} rx={3} fill={gloss(u)} />
            <polygon points="92,58 100,34 108,58" fill={cols[i]} />
            <polygon points="96,46 100,34 104,46" fill={INK} opacity=".7" />
            <rect x={92} y={92} width={16} height={26} fill={CREAM} opacity=".88" />
          </g>
        ))}
      </g>
    );
  },

  clay: ({ c, u }) => (
    <g>
      <Ground w={76} />
      {[[26, 100, 46, c.a], [76, 88, 50, c.b], [130, 104, 46, c.c]].map(([x, y, w, f], i) => (
        <g key={i}>
          <rect x={x as number} y={(y as number) + 14} width={w as number} height={50} rx={7} fill={CREAM} />
          <rect x={x as number} y={(y as number) + 14} width={w as number} height={50} rx={7} fill={gloss(u)} />
          <rect x={x as number} y={(y as number) + 32} width={w as number} height={14} fill={f as string} opacity=".9" />
          <rect x={(x as number) - 3} y={y as number} width={(w as number) + 6} height={18} rx={7} fill={f as string} />
          <rect x={(x as number) - 3} y={y as number} width={(w as number) + 6} height={18} rx={7} fill={gloss(u)} />
        </g>
      ))}
      <path d="M30 162 q18 -22 38 -4 t40 0 t38 -2" stroke={c.a} strokeWidth={13} strokeLinecap="round" fill="none" />
      <circle cx={170} cy={158} r={9} fill={c.b} />
    </g>
  ),

  watercolor: ({ c, u }) => {
    const wells = [c.a, c.b, c.c, "#f2b632", "#5fb39a", "#b5476b"];
    return (
      <g>
        <Ground w={76} />
        <rect x={28} y={44} width={144} height={42} rx={10} fill="#aab4c8" />
        <rect x={34} y={50} width={132} height={30} rx={6} fill={CREAM} opacity=".5" />
        <rect x={28} y={80} width={144} height={80} rx={10} fill="#cdd5e4" />
        <rect x={28} y={80} width={144} height={80} rx={10} fill={gloss(u)} />
        {wells.map((f, i) => (
          <g key={i}>
            <rect x={38 + (i % 3) * 44} y={92 + Math.floor(i / 3) * 32} width={38} height={24} rx={7} fill={CREAM} />
            <rect x={41 + (i % 3) * 44} y={95 + Math.floor(i / 3) * 32} width={32} height={18} rx={5} fill={f} />
          </g>
        ))}
        <line x1={118} y1={34} x2={184} y2={14} stroke={woodD(u)} strokeWidth={6} strokeLinecap="round" />
        <line x1={112} y1={36} x2={118} y2={34} stroke={c.a} strokeWidth={8} strokeLinecap="round" />
      </g>
    );
  },

  doll: ({ c, u, label }) => (
    <g>
      <Ground w={50} />
      <ellipse cx={72} cy={122} rx={9} ry={24} fill={SKIN} transform="rotate(22 72 122)" />
      <ellipse cx={128} cy={122} rx={9} ry={24} fill={SKIN} transform="rotate(-22 128 122)" />
      <rect x={82} y={140} width={14} height={32} rx={7} fill={SKIN} />
      <rect x={104} y={140} width={14} height={32} rx={7} fill={SKIN} />
      <ellipse cx={88} cy={175} rx={13} ry={7} fill={c.c} /><ellipse cx={112} cy={175} rx={13} ry={7} fill={c.c} />
      <path d="M70 90 H130 L148 152 H52z" fill={c.b} />
      <path d="M70 90 H130 L148 152 H52z" fill={gloss(u)} />
      <rect x={84} y={100} width={32} height={42} rx={6} fill={CREAM} opacity=".85" />
      {label === "dress" ? <rect x={68} y={50} width={64} height={56} rx={26} fill={c.a} /> : <g><circle cx={66} cy={66} r={12} fill={c.a} /><circle cx={134} cy={66} r={12} fill={c.a} /></g>}
      <circle cx={100} cy={60} r={29} fill={SKIN} />
      <path d="M69 58 a31 31 0 0 1 62 0 q-16 -14 -31 -12 q-15 -2 -31 12z" fill={c.a} />
      <circle cx={90} cy={64} r={3.2} fill={INK} /><circle cx={110} cy={64} r={3.2} fill={INK} />
      <circle cx={84} cy={73} r={5} fill="#f08a8a" opacity=".5" /><circle cx={116} cy={73} r={5} fill="#f08a8a" opacity=".5" />
      <path d="M93 76 q7 6 14 0" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <polygon points="64,44 80,52 64,60" fill={c.c} /><polygon points="96,52 80,52 64,44" fill={c.c} opacity=".6" />
    </g>
  ),

  figures: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <Hero x={50} y={128} s={0.95} fill={c.a} u={u} />
      <Hero x={100} y={116} s={1.2} fill={c.b} u={u} />
      <Hero x={152} y={128} s={0.95} fill={c.c} u={u} />
    </g>
  ),

  dino: ({ c, u }) => (
    <g>
      <Ground w={78} />
      {[[66, 86], [84, 74], [104, 70], [124, 74], [140, 86]].map(([x, y], i) => (
        <polygon key={i} points={`${x - 10},${y + 22} ${x},${y - 8} ${x + 10},${y + 22}`} fill={c.b} />
      ))}
      <path d="M150 108 Q186 104 194 132 Q172 126 150 134z" fill={c.a} />
      <ellipse cx={104} cy={116} rx={52} ry={30} fill={c.a} />
      <ellipse cx={104} cy={116} rx={52} ry={30} fill={gloss(u)} />
      <ellipse cx={104} cy={132} rx={36} ry={14} fill={CREAM} opacity=".3" />
      <path d="M58 110 q-26 -6 -32 12 q4 14 24 12 q12 -2 14 -12z" fill={c.a} />
      <circle cx={38} cy={120} r={2.8} fill={INK} />
      <path d="M30 130 q8 4 16 0" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />
      <rect x={72} y={136} width={17} height={32} rx={7} fill={c.a} /><rect x={122} y={136} width={17} height={32} rx={7} fill={c.a} />
      <rect x={72} y={136} width={17} height={32} rx={7} fill={INK} opacity=".12" /><rect x={122} y={136} width={17} height={32} rx={7} fill={INK} opacity=".12" />
    </g>
  ),

  balancebike: ({ c }) => (
    <g>
      <Ground w={82} />
      <circle cx={50} cy={138} r={30} fill="none" stroke={INK} strokeWidth={7} />
      <circle cx={150} cy={138} r={30} fill="none" stroke={INK} strokeWidth={7} />
      <circle cx={50} cy={138} r={6} fill={c.b} /><circle cx={150} cy={138} r={6} fill={c.b} />
      <polyline points="50,138 92,102 136,98 150,138" fill="none" stroke={c.a} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      <line x1={136} y1={98} x2={128} y2={76} stroke={c.a} strokeWidth={7} strokeLinecap="round" />
      <line x1={114} y1={76} x2={148} y2={72} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <circle cx={114} cy={76} r={5} fill={c.c} /><circle cx={148} cy={72} r={5} fill={c.c} />
      <line x1={92} y1={102} x2={90} y2={88} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <rect x={72} y={80} width={36} height={10} rx={5} fill={c.c} />
    </g>
  ),

  scooter: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <Slab x={46} y={140} w={104} h={11} r={5.5} fill={c.a} u={u} />
      <path d="M142 144 L130 64" stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <path d="M112 60 L150 56" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <circle cx={112} cy={60} r={6} fill={c.b} /><circle cx={150} cy={56} r={6} fill={c.b} />
      <path d="M142 146 q14 4 16 16" stroke={c.c} strokeWidth={6} fill="none" strokeLinecap="round" />
      <Wheel x={158} y={166} r={13} hub={c.b} />
      <Wheel x={62} y={162} r={11} hub={c.b} />
      <Wheel x={84} y={162} r={11} hub={c.b} />
      <path d="M44 138 q-6 -2 -6 6 v6 h14" fill="none" stroke={c.c} strokeWidth={5} strokeLinecap="round" />
    </g>
  ),

  bubbles: ({ c }) => (
    <g>
      <rect x={96} y={96} width={8} height={62} rx={4} fill={c.a} />
      <circle cx={100} cy={66} r={30} fill={c.b} opacity=".16" stroke={c.a} strokeWidth={8} />
      <rect x={64} y={142} width={72} height={34} rx={9} fill={c.b} />
      <rect x={72} y={134} width={56} height={12} rx={5} fill={c.a} />
      <rect x={72} y={150} width={56} height={14} rx={3} fill={CREAM} opacity=".6" />
      {[[158, 50, 17], [44, 84, 13], [160, 108, 10], [176, 78, 6], [38, 46, 8], [150, 140, 7]].map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={c.c} opacity=".18" stroke={c.c} strokeWidth={2} />
          <path d={`M${x - r * 0.55} ${y - r * 0.1} a${r * 0.6} ${r * 0.6} 0 0 1 ${r * 0.5} -${r * 0.5}`} stroke="#fff" strokeWidth={2.4} fill="none" strokeLinecap="round" />
        </g>
      ))}
    </g>
  ),

  ball: ({ u }) => {
    const pent = (cx: number, cy: number, r: number, rot = -90) =>
      Array.from({ length: 5 }, (_, i) => {
        const a = ((rot + i * 72) * Math.PI) / 180;
        return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
      }).join(" ");
    return (
      <g>
        <Ground w={52} y={176} />
        <clipPath id={`${u}b`}><circle cx={100} cy={96} r={62} /></clipPath>
        <circle cx={100} cy={96} r={62} fill={CREAM} />
        <g clipPath={`url(#${u}b)`}>
          <polygon points={pent(100, 96, 22)} fill={INK} />
          {Array.from({ length: 5 }, (_, i) => {
            const a = ((-90 + i * 72) * Math.PI) / 180;
            return (
              <g key={i}>
                <line x1={100 + Math.cos(a) * 22} y1={96 + Math.sin(a) * 22} x2={100 + Math.cos(a) * 44} y2={96 + Math.sin(a) * 44} stroke={INK} strokeWidth={3} />
                <polygon points={pent(100 + Math.cos(a) * 62, 96 + Math.sin(a) * 62, 22, -90 + i * 72 + 36)} fill={INK} />
              </g>
            );
          })}
        </g>
        <circle cx={100} cy={96} r={62} fill={gloss(u)} />
        <circle cx={100} cy={96} r={62} fill="none" stroke={INK} strokeOpacity=".15" strokeWidth={2} />
      </g>
    );
  },

  kite: ({ c }) => (
    <g>
      <polygon points="100,80 100,18 50,80" fill={c.a} />
      <polygon points="100,80 100,18 152,80" fill={c.b} />
      <polygon points="100,80 152,80 100,150" fill={c.a} opacity=".92" />
      <polygon points="100,80 100,150 50,80" fill={c.c} />
      <line x1={100} y1={18} x2={100} y2={150} stroke={INK} strokeOpacity=".5" strokeWidth={2.4} />
      <line x1={50} y1={80} x2={152} y2={80} stroke={INK} strokeOpacity=".5" strokeWidth={2.4} />
      <path d="M100 150 q-20 10 -4 24 q20 10 6 22" fill="none" stroke={INK} strokeOpacity=".6" strokeWidth={2.4} />
      {[[98, 162, c.b], [100, 178, c.c], [102, 192, c.a]].map(([x, y, f], i) => (
        <g key={i}><polygon points={`${x},${y} ${(x as number) - 9},${(y as number) - 6} ${(x as number) - 9},${(y as number) + 6}`} fill={f as string} /><polygon points={`${x},${y} ${(x as number) + 9},${(y as number) - 6} ${(x as number) + 9},${(y as number) + 6}`} fill={f as string} /></g>
      ))}
    </g>
  ),

  xylophone: ({ c, u }) => {
    const cols = [c.a, c.b, c.c, "#f2b632", "#5fb39a", c.a, c.b, c.c];
    return (
      <g>
        <Ground w={80} />
        <rect x={32} y={64} width={136} height={8} rx={4} fill={woodD(u)} />
        <rect x={32} y={128} width={136} height={8} rx={4} fill={woodD(u)} />
        {cols.map((f, i) => {
          const h = 100 - i * 6;
          return (
            <g key={i}>
              <Slab x={38 + i * 16} y={146 - h} w={14} h={h} r={4} fill={f} u={u} />
              <circle cx={45 + i * 16} cy={146 - h + 8} r={1.8} fill={CREAM} />
              <circle cx={45 + i * 16} cy={140} r={1.8} fill={CREAM} />
            </g>
          );
        })}
        <line x1={150} y1={178} x2={176} y2={104} stroke={woodD(u)} strokeWidth={5} strokeLinecap="round" />
        <line x1={170} y1={178} x2={188} y2={120} stroke={woodD(u)} strokeWidth={5} strokeLinecap="round" />
        <circle cx={176} cy={102} r={8} fill={c.a} /><circle cx={188} cy={117} r={8} fill={c.b} />
      </g>
    );
  },

  drum: ({ c, u }) => (
    <g>
      <Ground w={66} />
      <path d="M48 96 V138 a52 13 0 0 0 104 0 V96z" fill={c.a} />
      <path d="M48 96 V138 a52 13 0 0 0 104 0 V96z" fill={gloss(u)} />
      <path d="M48 104 L66 138 L84 104 L102 138 L120 104 L138 138 L152 108" stroke={CREAM} strokeWidth={5} fill="none" strokeLinejoin="round" />
      <ellipse cx={100} cy={96} rx={52} ry={14} fill={CREAM} />
      <ellipse cx={100} cy={96} rx={45} ry={10} fill="#f4ead6" stroke={c.b} strokeWidth={4} />
      <line x1={64} y1={26} x2={102} y2={88} stroke={woodD(u)} strokeWidth={6} strokeLinecap="round" />
      <line x1={136} y1={26} x2={98} y2={88} stroke={woodD(u)} strokeWidth={6} strokeLinecap="round" />
      <circle cx={104} cy={90} r={6} fill={c.c} /><circle cx={96} cy={90} r={6} fill={c.c} />
    </g>
  ),

  ukulele: ({ c, u }) => (
    <g>
      <Ground w={50} y={180} />
      <circle cx={100} cy={146} r={34} fill={c.a} />
      <circle cx={100} cy={108} r={26} fill={c.a} />
      <circle cx={100} cy={146} r={34} fill={gloss(u)} />
      <circle cx={100} cy={132} r={11} fill={INK} opacity=".78" />
      <rect x={86} y={156} width={28} height={7} rx={3} fill={woodD(u)} />
      <rect x={93} y={26} width={14} height={86} rx={3} fill={woodD(u)} />
      <rect x={88} y={10} width={24} height={26} rx={6} fill={c.b} />
      {[16, 26].map((y) => (<g key={y}><circle cx={84} cy={y} r={3.4} fill={CREAM} /><circle cx={116} cy={y} r={3.4} fill={CREAM} /></g>))}
      {[52, 68, 84].map((y) => <line key={y} x1={93} y1={y} x2={107} y2={y} stroke={CREAM} strokeOpacity=".8" strokeWidth={1.6} />)}
      {[-3, -1, 1, 3].map((o) => <line key={o} x1={100 + o * 1.8} y1={34} x2={100 + o * 3.6} y2={158} stroke={CREAM} strokeWidth={1.1} opacity=".9" />)}
    </g>
  ),

  piano: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <Slab x={24} y={60} w={152} h={30} r={9} fill={c.a} u={u} />
      <rect x={34} y={68} width={132} height={9} rx={4.5} fill={INK} opacity=".18" />
      <Slab x={24} y={86} w={152} h={74} r={10} fill={c.b} u={u} />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={34 + i * 16.5} y={98} width={15} height={52} rx={3} fill={CREAM} stroke={INK} strokeOpacity=".15" />
      ))}
      {[0, 1, 3, 4, 5].map((i) => (
        <rect key={i} x={34 + (i + 1) * 16.5 - 5.5} y={98} width={11} height={32} rx={2.5} fill={INK} />
      ))}
      <circle cx={46} cy={72} r={3.2} fill={c.c} /><circle cx={60} cy={72} r={3.2} fill={c.c} /><circle cx={74} cy={72} r={3.2} fill={c.c} />
      <rect x={36} y={160} width={14} height={14} rx={4} fill={woodD(u)} /><rect x={150} y={160} width={14} height={14} rx={4} fill={woodD(u)} />
    </g>
  ),

  shakers: ({ c, u }) => (
    <g>
      <Ground w={74} />
      <g transform="rotate(-14 66 110)">
        <rect x={60} y={88} width={12} height={66} rx={6} fill={wood(u)} />
        <ellipse cx={66} cy={64} rx={27} ry={32} fill={c.a} />
        <ellipse cx={66} cy={64} rx={27} ry={32} fill={gloss(u)} />
        {[[56, 50], [74, 58], [60, 72], [76, 78], [66, 40]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} fill={[c.b, c.c][i % 2]} />)}
      </g>
      <g transform="rotate(14 136 120)">
        <rect x={130} y={98} width={12} height={62} rx={6} fill={wood(u)} />
        <ellipse cx={136} cy={74} rx={26} ry={30} fill={c.b} />
        <ellipse cx={136} cy={74} rx={26} ry={30} fill={gloss(u)} />
        {[[126, 62], [146, 66], [130, 82], [146, 88], [136, 50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} fill={[c.a, CREAM][i % 2]} />)}
      </g>
      {[[40, c.c], [60, c.a], [80, c.b]].map(([x, f], i) => (
        <g key={i}><ellipse cx={x as number} cy={166} rx={11} ry={13} fill={f as string} /><ellipse cx={(x as number) - 3} cy={161} rx={3.4} ry={4.6} fill="#fff" opacity=".4" /></g>
      ))}
    </g>
  ),

  kitchen: ({ c, u }) => (
    <g>
      <Ground w={80} />
      <rect x={42} y={26} width={116} height={7} rx={3.5} fill={woodD(u)} />
      {[58, 84, 114, 140].map((x, i) => (
        <g key={x}>
          <line x1={x} y1={33} x2={x} y2={44} stroke={INK} strokeOpacity=".5" strokeWidth={2} />
          <ellipse cx={x} cy={52} rx={i % 2 ? 7 : 6} ry={9} fill={[c.a, c.c, c.b, c.a][i]} />
        </g>
      ))}
      <Slab x={32} y={80} w={136} h={84} r={8} fill={wood(u)} u={u} />
      <Slab x={26} y={70} w={148} h={14} r={7} fill={c.a} u={u} />
      <rect x={40} y={60} width={34} height={12} rx={3} fill={INK} opacity=".8" />
      <ellipse cx={56} cy={59} rx={17} ry={3.4} fill={INK} opacity=".55" />
      <rect x={74} y={52} width={14} height={4} rx={2} fill={INK} opacity=".7" />
      <rect x={122} y={56} width={30} height={16} rx={4} fill={c.b} />
      {[54, 82, 118, 146].map((x) => <circle key={x} cx={x} cy={96} r={5.4} fill={CREAM} stroke={INK} strokeOpacity=".3" />)}
      <rect x={46} y={108} width={108} height={48} rx={6} fill={c.b} />
      <rect x={56} y={118} width={88} height={30} rx={4} fill={INK} opacity=".72" />
      <path d="M62 142 l22 -22 h10 l-22 22z" fill="#fff" opacity=".2" />
      <rect x={60} y={102} width={80} height={5} rx={2.5} fill={CREAM} />
    </g>
  ),

  doctor: ({ c, u, label }) =>
    label === "tools" ? (
      <g>
        <Ground w={74} />
        <g transform="rotate(-24 70 84)">
          <rect x={64} y={30} width={12} height={88} rx={5} fill={wood(u)} />
          <rect x={44} y={22} width={52} height={22} rx={5} fill={INK} opacity=".85" />
        </g>
        <g transform="rotate(26 140 84)">
          <rect x={134} y={30} width={12} height={92} rx={6} fill="#aeb6c6" />
          <circle cx={140} cy={32} r={16} fill="none" stroke="#aeb6c6" strokeWidth={9} />
          <rect x={132} y={18} width={16} height={14} fill="#f3e6cf" />
        </g>
        <path d="M60 106 v-8 a12 12 0 0 1 12 -12 h56 a12 12 0 0 1 12 12 v8" fill="none" stroke={woodD(u)} strokeWidth={8} strokeLinecap="round" />
        <Slab x={34} y={104} w={132} h={62} r={10} fill={c.a} u={u} />
        <rect x={34} y={128} width={132} height={5} fill={INK} opacity=".18" />
        <rect x={88} y={118} width={24} height={14} rx={4} fill={c.b} />
        {[52, 70].map((x, i) => <circle key={x} cx={x} cy={148} r={6} fill={[c.c, CREAM][i]} />)}
        {[130, 148].map((x, i) => <circle key={x} cx={x} cy={148} r={6} fill={[CREAM, c.c][i]} />)}
      </g>
    ) : (
    <g>
      <Ground w={72} />
      <path d="M66 86 v-12 a14 14 0 0 1 14 -14 h40 a14 14 0 0 1 14 14 v12" fill="none" stroke={woodD(u)} strokeWidth={9} strokeLinecap="round" />
      <Slab x={36} y={84} w={128} h={78} r={18} fill={c.a} u={u} />
      <rect x={36} y={118} width={128} height={4} fill={INK} opacity=".16" />
      <circle cx={100} cy={124} r={24} fill={CREAM} />
      <rect x={94} y={108} width={12} height={32} rx={3} fill={c.b} /><rect x={84} y={118} width={32} height={12} rx={3} fill={c.b} />
      <path d="M52 40 v22 a20 20 0 0 0 40 0 v-22" fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M72 82 q0 22 24 24" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle cx={100} cy={106} r={6.5} fill={c.c} stroke={INK} strokeWidth={3} />
      <circle cx={52} cy={38} r={4} fill={c.c} /><circle cx={92} cy={38} r={4} fill={c.c} />
    </g>
    ),

  tea: ({ c, u }) => (
    <g>
      <ellipse cx={100} cy={166} rx={78} ry={11} fill={wood(u)} />
      <ellipse cx={100} cy={162} rx={78} ry={11} fill={woodD(u)} opacity=".35" />
      <path d="M54 100 q-28 8 -14 32 q8 12 22 6" fill="none" stroke={c.a} strokeWidth={9} strokeLinecap="round" />
      <path d="M118 110 q22 -6 30 -30 l9 5 q-6 34 -34 46z" fill={c.a} />
      <circle cx={88} cy={118} r={36} fill={c.a} />
      <circle cx={88} cy={118} r={36} fill={gloss(u)} />
      <path d="M62 112 q26 18 52 0" stroke={CREAM} strokeWidth={4} fill="none" opacity=".8" />
      <ellipse cx={88} cy={84} rx={21} ry={7} fill={c.b} />
      <circle cx={88} cy={74} r={7} fill={c.b} />
      {[[150, 146, c.b], [38, 152, c.c]].map(([x, y, f], i) => (
        <g key={i}>
          <ellipse cx={x as number} cy={(y as number) + 14} rx={21} ry={5} fill={CREAM} />
          <path d={`M${(x as number) - 16} ${(y as number) - 6} h32 l-5 20 h-22z`} fill={f as string} />
          <path d={`M${(x as number) + 16} ${(y as number) - 2} q10 2 6 10 q-3 4 -8 3`} fill="none" stroke={f as string} strokeWidth={3.4} />
        </g>
      ))}
    </g>
  ),

  sensoryballs: ({ c }) => (
    <g>
      <Ground w={78} />
      <Spiky x={62} y={102} r={32} fill={c.a} />
      <Spiky x={134} y={92} r={26} fill={c.b} />
      <Spiky x={100} y={150} r={26} fill={c.c} />
      <Spiky x={36} y={158} r={14} fill="#f2b632" />
      <Spiky x={168} y={146} r={17} fill="#5fb39a" />
    </g>
  ),

  fidget: ({ c, u }) => (
    <g>
      <Ground w={74} />
      <Slab x={28} y={42} w={144} h={116} r={20} fill={c.a} u={u} />
      <rect x={28} y={42} width={144} height={116} rx={20} fill={INK} opacity=".16" />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 54 + (i % 4) * 31;
        const y = 70 + Math.floor(i / 4) * 30;
        const f = [c.b, c.c, "#f2b632", "#5fb39a", CREAM, c.b][(i * 5) % 6];
        const pressed = i === 2 || i === 6 || i === 9;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={12.5} fill={INK} opacity=".25" />
            <circle cx={x} cy={y + (pressed ? 2 : -1)} r={11.5} fill={f} />
            {!pressed && <circle cx={x - 4} cy={y - 5} r={3.4} fill="#fff" opacity=".55" />}
          </g>
        );
      })}
    </g>
  ),

  jars: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <Jar x={22} y={74} w={48} h={90} fill={c.a} u={u} />
      <Jar x={76} y={60} w={48} h={104} fill={c.b} u={u} />
      <Jar x={130} y={84} w={48} h={80} fill={c.c} u={u} />
    </g>
  ),

  kitbox: ({ c, u, label }) => (
    <g>
      <Ground w={74} />
      {[[-12, c.b], [0, c.c], [12, CREAM]].map(([rot, f], i) => (
        <g key={i} transform={`rotate(${rot} 100 96)`}>
          <rect x={74} y={34} width={52} height={70} rx={6} fill={f as string} stroke={INK} strokeOpacity=".14" />
          <circle cx={100} cy={62} r={9} fill={[c.a, c.b, c.c][i]} />
          <rect x={84} y={78} width={32} height={4} rx={2} fill={INK} opacity=".25" />
        </g>
      ))}
      <Slab x={28} y={92} w={144} h={72} r={10} fill={c.a} u={u} />
      <rect x={24} y={84} width={152} height={20} rx={8} fill={c.b} />
      <rect x={24} y={84} width={152} height={20} rx={8} fill={gloss(u)} />
      {label === "story" ? (
        <g>
          <path d="M70 120 h28 a6 6 0 0 1 6 6 v24 a6 6 0 0 0 -6 -6 H70z" fill={CREAM} />
          <path d="M130 120 h-28 a6 6 0 0 0 -6 6 v24 a6 6 0 0 1 6 -6 h28z" fill={CREAM} opacity=".85" />
        </g>
      ) : (
        <text x={100} y={146} textAnchor="middle" fontSize={30} fontWeight={800} fill={CREAM} style={{ fontFamily: FONT }}>
          {label === "123" ? "123" : "ABC"}
        </text>
      )}
    </g>
  ),

  giftbox: ({ c, u, label }) => (
    <g>
      <Ground w={72} />
      <Peek kind={label} c={c} u={u} />
      <Slab x={46} y={106} w={108} h={60} r={8} fill={c.a} u={u} />
      <Slab x={40} y={92} w={120} h={22} r={8} fill={c.b} u={u} />
      <rect x={92} y={92} width={16} height={74} fill={c.c} />
      <rect x={92} y={92} width={16} height={74} fill={gloss(u)} />
      <ellipse cx={82} cy={86} rx={19} ry={11} fill={c.c} transform="rotate(-20 82 86)" />
      <ellipse cx={118} cy={86} rx={19} ry={11} fill={c.c} transform="rotate(20 118 86)" />
      <circle cx={100} cy={90} r={8} fill={c.c} />
      <circle cx={100} cy={90} r={8} fill={gloss(u)} />
    </g>
  ),

  wagon: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <Slab x={36} y={104} w={112} h={40} r={8} fill={wood(u)} u={u} />
      {[62, 88, 114].map((x) => <line key={x} x1={x} y1={104} x2={x} y2={144} stroke={woodD(u)} strokeOpacity=".5" strokeWidth={2.4} />)}
      <Slab x={44} y={78} w={26} h={26} r={4} fill={c.a} u={u} />
      <Slab x={76} y={84} w={22} h={20} r={4} fill={c.b} u={u} />
      <circle cx={118} cy={92} r={12} fill={c.c} />
      <path d="M148 116 L180 72" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <rect x={172} y={64} width={16} height={9} rx={4.5} fill={c.a} transform="rotate(-48 180 68)" />
      <Wheel x={62} y={150} r={13} hub={c.a} />
      <Wheel x={126} y={150} r={13} hub={c.a} />
    </g>
  ),
};

