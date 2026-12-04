import type { ArtKind } from "./kinds";
import {
  CREAM, INK, Ground, Orb, Slab, starPoints,
  gloss, wood, woodD,
  type Draw,
} from "./kit";

const FONT = 'var(--font-display), system-ui, sans-serif';
const URDU_FONT = '"Noto Naskh Arabic", "Segoe UI", system-ui, sans-serif';

/** A wooden cube with a lit top and a shaded side. */
function Cube({
  x, y, s, fill, letter, u, font = FONT,
}: { x: number; y: number; s: number; fill: string; letter?: string; u: string; font?: string }) {
  const d = Math.round(s * 0.2);
  return (
    <g>
      <polygon points={`${x},${y} ${x + d},${y - d} ${x + s + d},${y - d} ${x + s},${y}`} fill={fill} />
      <polygon points={`${x},${y} ${x + d},${y - d} ${x + s + d},${y - d} ${x + s},${y}`} fill="#fff" opacity=".38" />
      <polygon points={`${x + s},${y} ${x + s + d},${y - d} ${x + s + d},${y + s - d} ${x + s},${y + s}`} fill={fill} />
      <polygon points={`${x + s},${y} ${x + s + d},${y - d} ${x + s + d},${y + s - d} ${x + s},${y + s}`} fill={INK} opacity=".2" />
      <rect x={x} y={y} width={s} height={s} rx={3} fill={fill} />
      <rect x={x} y={y} width={s} height={s} rx={3} fill={gloss(u)} />
      {letter && (
        <text
          x={x + s / 2} y={y + s * 0.68} textAnchor="middle" fontSize={s * 0.52}
          fontWeight={800} fill={CREAM} style={{ fontFamily: font }}
        >
          {letter}
        </text>
      )}
    </g>
  );
}

function Cup({ x, y, w, h, fill, u }: { x: number; y: number; w: number; h: number; fill: string; u: string }) {
  const inset = w * 0.14;
  return (
    <g>
      <path d={`M${x} ${y} H${x + w} L${x + w - inset} ${y + h} H${x + inset} Z`} fill={fill} />
      <path d={`M${x} ${y} H${x + w} L${x + w - inset} ${y + h} H${x + inset} Z`} fill={gloss(u)} />
      <rect x={x - 2} y={y - 4} width={w + 4} height={7} rx={3.5} fill={fill} />
      <rect x={x - 2} y={y - 4} width={w + 4} height={7} rx={3.5} fill="#fff" opacity=".3" />
    </g>
  );
}

function emblem(kind: string | undefined, cx: number, cy: number, color: string) {
  if (kind === "dino") {
    return <polygon points={`${cx - 10},${cy + 6} ${cx - 5},${cy - 8} ${cx},${cy + 6} ${cx + 5},${cy - 8} ${cx + 10},${cy + 6}`} fill={color} />;
  }
  if (kind === "map") {
    return <path d={`M${cx - 11} ${cy} q4 -10 10 -6 q4 -6 11 2 q-2 9 -8 8 q-6 5 -13 -4z`} fill={color} />;
  }
  return (
    <g fill={color}>
      <ellipse cx={cx} cy={cy + 4} rx={8} ry={6} />
      <circle cx={cx - 9} cy={cy - 4} r={3.4} />
      <circle cx={cx - 3} cy={cy - 9} r={3.4} />
      <circle cx={cx + 4} cy={cy - 9} r={3.4} />
      <circle cx={cx + 10} cy={cy - 4} r={3.4} />
    </g>
  );
}

export const setA: Partial<Record<ArtKind, Draw>> = {
  rings: ({ c, u }) => (
    <g>
      <Ground />
      <Slab x={48} y={158} w={104} h={14} r={7} fill={woodD(u)} u={u} />
      <rect x={95} y={34} width={10} height={128} rx={5} fill={wood(u)} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Slab key={i} x={100 - (46 - i * 7)} y={140 - i * 21} w={(46 - i * 7) * 2} h={20} r={10} fill={[c.a, c.b, c.c][i % 3]} u={u} />
      ))}
      <Orb x={100} y={30} r={10} fill={c.a} u={u} />
    </g>
  ),

  rattle: ({ c, u }) => (
    <g>
      <Ground w={58} />
      <circle cx={100} cy={160} r={17} fill="none" stroke={c.b} strokeWidth={9} />
      <rect x={93} y={96} width={14} height={50} rx={7} fill={wood(u)} />
      <Orb x={100} y={66} r={36} fill={c.a} u={u} />
      <circle cx={100} cy={66} r={14} fill={CREAM} />
      <circle cx={100} cy={66} r={6} fill={c.b} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={100 + Math.cos((i * Math.PI) / 3) * 25} cy={66 + Math.sin((i * Math.PI) / 3) * 25} r={4.2} fill={i % 2 ? c.c : CREAM} />
      ))}
    </g>
  ),

  shapesorter: ({ c, u }) => (
    <g>
      <Ground w={72} />
      <polygon points="50,78 74,56 154,56 130,78" fill="#f3dfbf" />
      <polygon points="130,78 154,56 154,138 130,160" fill={woodD(u)} />
      <rect x={50} y={78} width={80} height={82} rx={6} fill={wood(u)} />
      <rect x={50} y={78} width={80} height={82} rx={6} fill={gloss(u)} />
      <circle cx={76} cy={106} r={12} fill={INK} opacity=".5" />
      <polygon points="108,94 121,118 95,118" fill={INK} opacity=".5" />
      <rect x={64} y={126} width={24} height={24} rx={3} fill={INK} opacity=".5" />
      <polygon points={starPoints(108, 138, 13)} fill={INK} opacity=".5" />
      <polygon points="18,170 46,170 32,146" fill={c.b} />
      <circle cx={166} cy={160} r={13} fill={c.a} />
      <polygon points={starPoints(176, 124, 13)} fill={c.c} />
    </g>
  ),

  playgym: ({ c }) => (
    <g>
      <ellipse cx={100} cy={150} rx={82} ry={26} fill={c.c} />
      <ellipse cx={100} cy={150} rx={82} ry={26} fill="#fff" opacity=".22" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={46 + i * 22} cy={150 + (i % 2 ? 6 : -4)} r={3.4} fill={CREAM} opacity=".8" />
      ))}
      <path d="M40 150 C34 70 66 36 100 36 C134 36 166 70 160 150" fill="none" stroke="#d9ab74" strokeWidth={9} strokeLinecap="round" />
      <line x1={100} y1={40} x2={100} y2={92} stroke={INK} strokeOpacity=".4" strokeWidth={2} />
      <circle cx={100} cy={102} r={11} fill={c.a} />
      <line x1={70} y1={50} x2={68} y2={98} stroke={INK} strokeOpacity=".4" strokeWidth={2} />
      <polygon points={starPoints(68, 108, 12)} fill={c.b} />
      <line x1={130} y1={50} x2={132} y2={98} stroke={INK} strokeOpacity=".4" strokeWidth={2} />
      <path d="M132 98 a11 11 0 1 0 0 22 a8 8 0 1 1 0 -22z" fill={CREAM} />
    </g>
  ),

  mobile: ({ c, u }) => (
    <g>
      <rect x={34} y={32} width={132} height={9} rx={4.5} fill={wood(u)} />
      <circle cx={100} cy={26} r={6} fill={c.a} />
      <line x1={100} y1={32} x2={100} y2={32} stroke={INK} />
      {[[52, 66, 0], [100, 110, 1], [148, 80, 2]].map(([x, len, i]) => (
        <line key={i} x1={x} y1={41} x2={x} y2={len} stroke={INK} strokeOpacity=".35" strokeWidth={2} />
      ))}
      <path d="M52 66 a16 16 0 1 0 0 32 a12 12 0 1 1 0 -32z" fill={CREAM} />
      <polygon points={starPoints(100, 128, 17)} fill={c.a} />
      <g fill={c.b}>
        <circle cx={140} cy={96} r={9} /><circle cx={152} cy={90} r={11} /><circle cx={164} cy={98} r={8} />
        <rect x={136} y={96} width={34} height={10} rx={5} />
      </g>
      <circle cx={52} cy={112} r={7} fill={c.c} />
    </g>
  ),

  plush: ({ c, u }) => (
    <g>
      <Ground w={54} />
      <circle cx={68} cy={48} r={17} fill={c.a} />
      <circle cx={132} cy={48} r={17} fill={c.a} />
      <circle cx={68} cy={48} r={8} fill={c.b} />
      <circle cx={132} cy={48} r={8} fill={c.b} />
      <ellipse cx={100} cy={134} rx={40} ry={40} fill={c.a} />
      <ellipse cx={100} cy={140} rx={24} ry={27} fill={CREAM} opacity=".8" />
      <ellipse cx={62} cy={122} rx={11} ry={20} fill={c.a} transform="rotate(24 62 122)" />
      <ellipse cx={138} cy={122} rx={11} ry={20} fill={c.a} transform="rotate(-24 138 122)" />
      <ellipse cx={76} cy={172} rx={16} ry={11} fill={c.a} />
      <ellipse cx={124} cy={172} rx={16} ry={11} fill={c.a} />
      <circle cx={100} cy={72} r={36} fill={c.a} />
      <circle cx={100} cy={72} r={36} fill={gloss(u)} />
      <ellipse cx={100} cy={84} rx={16} ry={12} fill={CREAM} />
      <ellipse cx={100} cy={79} rx={6} ry={4.5} fill={INK} />
      <circle cx={86} cy={64} r={3.6} fill={INK} />
      <circle cx={114} cy={64} r={3.6} fill={INK} />
      <path d="M100 84 v6 M92 91 q8 6 16 0" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />
      <path d="M86 108 l14 8 l14 -8 l-14 -4z" fill={c.c} />
    </g>
  ),

  blocks: ({ c, u }) => (
    <g>
      <Ground w={74} />
      <Cube x={34} y={118} s={52} fill={c.a} letter="A" u={u} />
      <Cube x={98} y={118} s={52} fill={c.b} letter="B" u={u} />
      <Cube x={66} y={60} s={52} fill={c.c} letter="C" u={u} />
    </g>
  ),

  train: ({ c, u, label }) => (
    <g>
      <rect x={10} y={156} width={180} height={7} rx={3.5} fill={INK} opacity=".14" />
      <circle cx={34} cy={74} r={7} fill={CREAM} opacity=".85" />
      <circle cx={44} cy={62} r={9} fill={CREAM} opacity=".7" />
      <circle cx={58} cy={50} r={11} fill={CREAM} opacity=".55" />
      <rect x={28} y={86} width={14} height={20} rx={3} fill={INK} opacity=".8" />
      <Slab x={16} y={104} w={60} h={40} r={9} fill={c.a} u={u} />
      <Slab x={52} y={88} w={26} h={22} r={5} fill={c.b} u={u} />
      <rect x={60} y={94} width={10} height={9} rx={2} fill={CREAM} opacity=".85" />
      <Slab x={82} y={114} w={46} h={30} r={7} fill={c.b} u={u} />
      <Slab x={134} y={114} w={46} h={30} r={7} fill={c.c} u={u} />
      <rect x={74} y={126} width={10} height={6} fill={INK} opacity=".55" />
      <rect x={126} y={126} width={10} height={6} fill={INK} opacity=".55" />
      {label === "123" && (
        <g fill={CREAM} fontWeight={800} fontSize={20} textAnchor="middle" style={{ fontFamily: FONT }}>
          <text x={36} y={133}>1</text><text x={105} y={136}>2</text><text x={157} y={136}>3</text>
        </g>
      )}
      {[[34, 150], [62, 150], [96, 150], [118, 150], [148, 150], [170, 150]].map(([x, y]) => (
        <g key={x}><circle cx={x} cy={y} r={9} fill={INK} /><circle cx={x} cy={y} r={4} fill={CREAM} /></g>
      ))}
    </g>
  ),

  farm: ({ c, u }) => (
    <g>
      <Ground w={80} />
      <rect x={30} y={104} width={64} height={38} rx={16} fill={CREAM} />
      <path d="M40 112 a12 10 0 0 1 22 2 a10 8 0 0 1 -22 0z M70 124 a10 9 0 1 1 16 6 a9 7 0 0 1 -16 -6z" fill={INK} opacity=".78" />
      <rect x={34} y={134} width={9} height={28} rx={3} fill={CREAM} /><rect x={80} y={134} width={9} height={28} rx={3} fill={CREAM} />
      <rect x={34} y={154} width={9} height={8} rx={2} fill={INK} /><rect x={80} y={154} width={9} height={8} rx={2} fill={INK} />
      <rect x={86} y={88} width={30} height={32} rx={12} fill={CREAM} />
      <rect x={90} y={104} width={24} height={16} rx={7} fill={c.b} />
      <circle cx={98} cy={110} r={2.2} fill={INK} /><circle cx={106} cy={110} r={2.2} fill={INK} />
      <circle cx={98} cy={97} r={2.6} fill={INK} /><circle cx={108} cy={97} r={2.6} fill={INK} />
      <path d="M90 90 l-6 -8 l10 3z M112 90 l6 -8 l-10 3z" fill={c.a} />
      <ellipse cx={146} cy={132} rx={30} ry={22} fill={c.b} />
      <ellipse cx={146} cy={132} rx={30} ry={22} fill={gloss(u)} />
      <circle cx={170} cy={120} r={16} fill={c.b} />
      <ellipse cx={178} cy={124} rx={8} ry={6} fill={c.c} />
      <path d="M163 108 l-4 -10 l11 5z M178 107 l8 -8 l-1 12z" fill={c.c} />
      <circle cx={168} cy={117} r={2.2} fill={INK} />
      <rect x={128} y={146} width={9} height={18} rx={3} fill={c.c} /><rect x={154} y={146} width={9} height={18} rx={3} fill={c.c} />
      <path d="M118 124 q-10 -8 -2 -14" stroke={c.c} strokeWidth={3} fill="none" strokeLinecap="round" />
    </g>
  ),

  abacus: ({ c, u }) => (
    <g>
      <Ground w={74} />
      <rect x={36} y={44} width={128} height={112} rx={10} fill="none" stroke={wood(u)} strokeWidth={10} />
      {[0, 1, 2, 3].map((r) => (
        <g key={r}>
          <line x1={42} y1={68 + r * 26} x2={158} y2={68 + r * 26} stroke="#b9854d" strokeWidth={3} />
          {Array.from({ length: 6 }, (_, i) => {
            const left = i < 2 + r;
            const x = left ? 52 + i * 15 : 158 - (5 - i) * 15 - 6;
            return <Orb key={i} x={x} y={68 + r * 26} r={8.6} fill={r % 2 ? [c.b, c.c][i % 2] : [c.a, c.c][i % 2]} u={u} />;
          })}
        </g>
      ))}
    </g>
  ),

  dollhouse: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <rect x={48} y={92} width={104} height={70} rx={4} fill="#f6e9cf" />
      <rect x={48} y={92} width={104} height={70} rx={4} fill={gloss(u)} />
      <rect x={132} y={50} width={14} height={30} fill={c.c} />
      <polygon points="38,98 100,46 162,98" fill={c.a} />
      <polygon points="38,98 100,46 162,98" fill={gloss(u)} />
      <circle cx={100} cy={78} r={9} fill={CREAM} />
      <circle cx={100} cy={78} r={9} fill="none" stroke={woodD(u)} strokeWidth={3} />
      <rect x={58} y={108} width={24} height={24} rx={3} fill="#bcd6e6" />
      <path d="M70 108 v24 M58 120 h24" stroke={CREAM} strokeWidth={2.4} />
      <rect x={118} y={108} width={24} height={24} rx={3} fill="#bcd6e6" />
      <path d="M130 108 v24 M118 120 h24" stroke={CREAM} strokeWidth={2.4} />
      <rect x={88} y={126} width={24} height={36} rx={11} fill={c.b} />
      <circle cx={106} cy={146} r={2} fill={CREAM} />
      <rect x={54} y={132} width={32} height={6} rx={3} fill={c.c} />
      <circle cx={60} cy={131} r={3} fill={c.a} /><circle cx={70} cy={130} r={3} fill={c.b} />
    </g>
  ),

  pegpuzzle: ({ c, u }) => (
    <g>
      <Ground w={74} />
      <rect x={30} y={58} width={140} height={104} rx={12} fill={wood(u)} />
      <rect x={30} y={58} width={140} height={104} rx={12} fill={gloss(u)} />
      <circle cx={68} cy={110} r={22} fill={INK} opacity=".18" />
      <rect x={96} y={90} width={40} height={40} rx={7} fill={INK} opacity=".18" />
      <polygon points="150,130 164,130 157,112" fill={INK} opacity=".18" />
      <Orb x={68} y={96} r={22} fill={c.a} u={u} />
      <circle cx={68} cy={96} r={6} fill={wood(u)} />
      <Slab x={98} y={74} w={40} h={40} r={7} fill={c.b} u={u} />
      <circle cx={118} cy={94} r={6} fill={wood(u)} />
      <polygon points="138,152 168,152 153,124" fill={c.c} />
      <circle cx={153} cy={144} r={5} fill={wood(u)} />
    </g>
  ),

  stackcubes: ({ c, u }) => (
    <g>
      <Ground w={66} />
      <Cube x={52} y={112} s={64} fill={c.a} u={u} />
      <Cube x={58} y={76} s={52} fill={c.a} u={u} />
      <Cube x={64} y={46} s={40} fill={c.a} u={u} />
      <rect x={64} y={46} width={40} height={40} rx={3} fill="#fff" opacity=".12" />
      <Cube x={72} y={22} s={30} fill={c.b} u={u} />
    </g>
  ),

  busyboard: ({ c, u }) => (
    <g>
      <Ground w={74} />
      <rect x={28} y={36} width={144} height={128} rx={16} fill={wood(u)} />
      <rect x={28} y={36} width={144} height={128} rx={16} fill={gloss(u)} />
      <path d="M52 66 v-8 a10 10 0 0 1 20 0 v8" fill="none" stroke="#9aa3b2" strokeWidth={5} />
      <rect x={46} y={64} width={32} height={26} rx={5} fill={c.a} />
      <circle cx={62} cy={77} r={3.4} fill={INK} />
      <circle cx={128} cy={72} r={22} fill={c.b} />
      <path d="M128 52 v40 M108 72 h40 M114 58 l28 28 M142 58 l-28 28" stroke={CREAM} strokeWidth={3} />
      <circle cx={128} cy={72} r={5} fill={CREAM} />
      <rect x={46} y={104} width={56} height={11} rx={5.5} fill={INK} opacity=".25" />
      <circle cx={82} cy={109.5} r={9} fill={c.c} />
      <rect x={118} y={102} width={40} height={20} rx={10} fill={c.c} />
      <circle cx={148} cy={112} r={7} fill={CREAM} />
      {[56, 84, 112].map((x, i) => <circle key={x} cx={x} cy={142} r={9} fill={[c.a, c.b, c.c][i]} />)}
      <rect x={132} y={134} width={28} height={9} rx={4.5} fill="#9aa3b2" />
      <circle cx={136} cy={138.5} r={3} fill={CREAM} />
    </g>
  ),

  letters: ({ c, u, label }) => {
    const text = (label ?? "ABCXYZ").split("");
    const urdu = /[؀-ۿ]/.test(label ?? "");
    return (
      <g>
        <Ground w={76} />
        <rect x={28} y={66} width={144} height={92} rx={12} fill={wood(u)} />
        <rect x={28} y={66} width={144} height={92} rx={12} fill={gloss(u)} />
        <rect x={38} y={76} width={124} height={72} rx={8} fill={INK} opacity=".1" />
        {text.slice(0, 6).map((ch, i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const x = 46 + col * 38;
          const y = 82 + row * 34;
          return (
            <g key={i}>
              <Slab x={x} y={y} w={32} h={30} r={5} fill={[c.a, c.b, c.c][(col + row) % 3]} u={u} />
              <text
                x={x + 16} y={y + 22} textAnchor="middle" fontSize={20} fontWeight={800} fill={CREAM}
                style={{ fontFamily: urdu ? URDU_FONT : FONT }}
              >
                {ch}
              </text>
            </g>
          );
        })}
      </g>
    );
  },

  beads: ({ c, u }) => (
    <g>
      <Ground w={72} />
      <path d="M26 156 q74 52 148 0 z" fill={wood(u)} />
      <path d="M26 156 q74 52 148 0 z" fill={gloss(u)} />
      {Array.from({ length: 11 }, (_, i) => {
        const t = i / 10;
        const x = (1 - t) * (1 - t) * 30 + 2 * (1 - t) * t * 100 + t * t * 170;
        const y = (1 - t) * (1 - t) * 106 + 2 * (1 - t) * t * 16 + t * t * 112;
        return <Orb key={i} x={x} y={y} r={10} fill={[c.a, c.b, c.c, CREAM][i % 4]} u={u} />;
      })}
      {[[70, 158], [96, 164], [124, 158], [150, 152]].map(([x, y], i) => (
        <Orb key={i} x={x} y={y} r={9} fill={[c.c, c.a, c.b, c.c][i]} u={u} />
      ))}
    </g>
  ),

  jigsaw: ({ c, u, label }) => (
    <g>
      <Ground w={76} />
      <g transform="rotate(-4 100 100)">
        <Slab x={34} y={34} w={62} h={62} r={9} fill={c.a} u={u} />
        <circle cx={65} cy={34} r={8} fill={c.a} />
        {emblem(label, 65, 66, CREAM)}
        <Slab x={100} y={38} w={62} h={62} r={9} fill={c.b} u={u} />
        <circle cx={162} cy={69} r={8} fill={c.b} />
        {emblem(label, 131, 70, CREAM)}
        <Slab x={30} y={102} w={62} h={62} r={9} fill={c.c} u={u} />
        <circle cx={30} cy={133} r={8} fill={c.c} />
        {emblem(label, 61, 134, CREAM)}
        <Slab x={96} y={106} w={62} h={62} r={9} fill={wood(u)} u={u} />
        <circle cx={127} cy={168} r={8} fill={woodD(u)} />
        {emblem(label, 127, 138, c.a)}
      </g>
    </g>
  ),

  clock: ({ c, u }) => (
    <g>
      <Ground w={50} />
      <rect x={66} y={150} width={14} height={22} rx={5} fill={woodD(u)} />
      <rect x={120} y={150} width={14} height={22} rx={5} fill={woodD(u)} />
      <circle cx={100} cy={96} r={68} fill={wood(u)} />
      <circle cx={100} cy={96} r={68} fill={gloss(u)} />
      <circle cx={100} cy={96} r={56} fill={CREAM} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return (
          <line key={i} x1={100 + Math.sin(a) * 47} y1={96 - Math.cos(a) * 47} x2={100 + Math.sin(a) * 53} y2={96 - Math.cos(a) * 53} stroke={INK} strokeWidth={i % 3 === 0 ? 3.4 : 1.8} strokeLinecap="round" />
        );
      })}
      <g fill={INK} fontSize={15} fontWeight={800} textAnchor="middle" style={{ fontFamily: FONT }}>
        <text x={100} y={58}>12</text><text x={141} y={101}>3</text><text x={100} y={146}>6</text><text x={59} y={101}>9</text>
      </g>
      <line x1={100} y1={96} x2={100} y2={64} stroke={c.b} strokeWidth={4} strokeLinecap="round" />
      <line x1={100} y1={96} x2={122} y2={104} stroke={c.a} strokeWidth={6} strokeLinecap="round" />
      <circle cx={100} cy={96} r={5} fill={INK} />
    </g>
  ),

  flashcards: ({ c }) => (
    <g>
      <Ground w={64} />
      {[[-16, c.a, 0], [0, c.b, 1], [16, c.c, 2]].map(([rot, col, i]) => (
        <g key={i as number} transform={`rotate(${rot} 100 168)`}>
          <rect x={72} y={72} width={56} height={84} rx={7} fill={CREAM} stroke={INK} strokeOpacity=".12" />
          <rect x={72} y={72} width={56} height={26} rx={7} fill={col as string} />
          {i === 0 && <circle cx={100} cy={126} r={14} fill={c.a} />}
          {i === 1 && <polygon points={starPoints(100, 126, 16)} fill={c.b} />}
          {i === 2 && <polygon points="100,110 116,140 84,140" fill={c.c} />}
        </g>
      ))}
    </g>
  ),

  boardgame: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <g transform="rotate(-5 100 100)">
        <rect x={32} y={44} width={136} height={116} rx={12} fill={c.a} />
        <rect x={40} y={52} width={120} height={100} rx={8} fill={CREAM} />
        {Array.from({ length: 12 }, (_, i) => {
          const pos: [number, number][] = [[46, 58], [66, 58], [86, 58], [106, 58], [126, 58], [142, 58], [142, 78], [142, 98], [142, 118], [142, 134], [122, 134], [102, 134]];
          const [x, y] = pos[i];
          return <rect key={i} x={x} y={y} width={16} height={16} rx={4} fill={[c.b, c.c, c.a][i % 3]} opacity=".9" />;
        })}
        <circle cx={92} cy={96} r={20} fill={c.c} />
        <circle cx={92} cy={96} r={20} fill={gloss(u)} />
        <ellipse cx={92} cy={96} rx={32} ry={6} fill="none" stroke={c.a} strokeWidth={3} transform="rotate(-18 92 96)" />
      </g>
      <g>
        <circle cx={58} cy={150} r={8} fill={c.b} /><path d="M58 150 l-9 22 h18z" fill={c.b} />
        <circle cx={82} cy={156} r={8} fill={c.c} /><path d="M82 156 l-9 20 h18z" fill={c.c} />
        <Slab x={140} y={140} w={28} h={28} r={6} fill={CREAM} u={u} />
        <g fill={INK}><circle cx={147} cy={147} r={2.6} /><circle cx={161} cy={147} r={2.6} /><circle cx={154} cy={154} r={2.6} /><circle cx={147} cy={161} r={2.6} /><circle cx={161} cy={161} r={2.6} /></g>
      </g>
    </g>
  ),

  memory: ({ c, u }) => (
    <g>
      <Ground w={76} />
      {Array.from({ length: 9 }, (_, i) => {
        const x = 38 + (i % 3) * 44;
        const y = 36 + Math.floor(i / 3) * 44;
        const up = i === 1 || i === 4 || i === 6;
        return (
          <g key={i}>
            <Slab x={x} y={y} w={38} h={38} r={7} fill={up ? CREAM : [c.a, c.b, c.c][i % 3]} u={u} />
            {!up && <circle cx={x + 19} cy={y + 19} r={7} fill={CREAM} opacity=".55" />}
            {i === 1 && <circle cx={x + 19} cy={y + 19} r={11} fill={c.a} />}
            {i === 4 && <polygon points={starPoints(x + 19, y + 19, 13)} fill={c.b} />}
            {i === 6 && <polygon points={`${x + 19},${y + 8} ${x + 31},${y + 30} ${x + 7},${y + 30}`} fill={c.c} />}
          </g>
        );
      })}
    </g>
  ),

  chess: ({ c, u }) => (
    <g>
      <Ground w={76} />
      <rect x={34} y={78} width={132} height={84} rx={6} fill={woodD(u)} />
      {Array.from({ length: 4 }, (_, r) =>
        Array.from({ length: 6 }, (_, k) => (
          <rect key={`${r}-${k}`} x={40 + k * 20} y={84 + r * 19.5} width={20} height={19.5} fill={(r + k) % 2 ? "#a97a45" : "#f1dcb8"} />
        ))
      )}
      <ellipse cx={80} cy={104} rx={11} ry={4} fill={INK} opacity=".18" />
      <path d="M72 108 l3 -26 h10 l3 26z" fill={c.a} /><circle cx={80} cy={76} r={7} fill={c.a} />
      <rect x={78} y={56} width={4} height={14} fill={c.a} /><rect x={74} y={60} width={12} height={4} fill={c.a} />
      <rect x={70} y={106} width={20} height={5} rx={2.5} fill={c.a} />
      <ellipse cx={132} cy={122} rx={9} ry={3.5} fill={INK} opacity=".18" />
      <path d="M126 126 l2 -14 h8 l2 14z" fill={c.b} /><circle cx={132} cy={104} r={6} fill={c.b} />
      <rect x={124} y={125} width={16} height={4.5} rx={2} fill={c.b} />
    </g>
  ),

  cards: ({ c }) => (
    <g>
      <Ground w={64} />
      {[[-26, c.a, "3"], [-9, c.b, "7"], [9, c.c, "5"], [26, c.a, "9"]].map(([rot, col, n], i) => (
        <g key={i} transform={`rotate(${rot} 100 172)`}>
          <rect x={70} y={56} width={60} height={92} rx={8} fill={CREAM} stroke={INK} strokeOpacity=".14" />
          <text x={100} y={112} textAnchor="middle" fontSize={44} fontWeight={800} fill={col as string} style={{ fontFamily: FONT }}>{n}</text>
          <text x={80} y={76} fontSize={13} fontWeight={800} fill={col as string} style={{ fontFamily: FONT }}>{n}</text>
        </g>
      ))}
    </g>
  ),

  faces: ({ c, u }) => (
    <g>
      <Ground w={72} />
      {[[62, 78, c.a, 0], [138, 78, c.b, 1], [100, 142, c.c, 2]].map(([x, y, col, i]) => (
        <g key={i as number}>
          <Orb x={x as number} y={y as number} r={34} fill={col as string} u={u} />
          <circle cx={(x as number) - 11} cy={(y as number) - 6} r={4} fill={INK} />
          <circle cx={(x as number) + 11} cy={(y as number) - 6} r={4} fill={INK} />
          {i === 0 && <path d={`M${(x as number) - 14} ${(y as number) + 8} q14 14 28 0`} stroke={INK} strokeWidth={3.6} fill="none" strokeLinecap="round" />}
          {i === 1 && <path d={`M${(x as number) - 12} ${(y as number) + 16} q12 -12 24 0`} stroke={INK} strokeWidth={3.6} fill="none" strokeLinecap="round" />}
          {i === 2 && <ellipse cx={x as number} cy={(y as number) + 13} rx={7} ry={9} fill={INK} />}
        </g>
      ))}
    </g>
  ),

  cups: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <Cup x={20} y={104} w={52} h={58} fill={c.a} u={u} />
      <Cup x={74} y={116} w={46} h={46} fill={c.b} u={u} />
      <Cup x={122} y={126} w={40} h={36} fill={c.c} u={u} />
      <Cup x={152} y={140} w={30} h={22} fill={c.a} u={u} />
      <Cup x={52} y={52} w={56} h={52} fill={c.c} u={u} />
      <Cup x={116} y={72} w={44} h={40} fill={c.b} u={u} />
    </g>
  ),
};
