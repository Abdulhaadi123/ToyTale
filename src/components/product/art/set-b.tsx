import type { ArtKind } from "./kinds";
import {
  CREAM, INK, Gear, Ground, Slab, Wheel, starPoints,
  gloss, wood, woodD,
  type Draw,
} from "./kit";

function Brick({
  x, y, w, h = 22, fill, studs, u,
}: { x: number; y: number; w: number; h?: number; fill: string; studs: number; u: string }) {
  const gap = w / studs;
  return (
    <g>
      {Array.from({ length: studs }, (_, i) => (
        <rect key={i} x={x + gap * i + gap * 0.2} y={y - 6} width={gap * 0.6} height={8} rx={2.5} fill={fill} />
      ))}
      <rect x={x} y={y} width={w} height={h} rx={3.5} fill={fill} />
      <rect x={x} y={y} width={w} height={h} rx={3.5} fill={gloss(u)} />
      <rect x={x} y={y + h - 4} width={w} height={4} rx={2} fill={INK} opacity=".16" />
    </g>
  );
}

export const setB: Partial<Record<ArtKind, Draw>> = {
  gears: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <rect x={24} y={32} width={152} height={136} rx={14} fill={wood(u)} />
      <rect x={24} y={32} width={152} height={136} rx={14} fill={gloss(u)} />
      <Gear x={70} y={114} r={34} fill={c.a} spin={6} />
      <Gear x={136} y={76} r={26} fill={c.b} spin={12} />
      <Gear x={142} y={138} r={20} fill={c.c} spin={4} />
      <circle cx={44} cy={52} r={4} fill={woodD(u)} /><circle cx={156} cy={52} r={4} fill={woodD(u)} />
      <circle cx={44} cy={150} r={4} fill={woodD(u)} />
    </g>
  ),

  bridge: ({ c, u }) => (
    <g>
      <Ground w={80} />
      <rect x={18} y={122} width={22} height={42} rx={4} fill={woodD(u)} />
      <rect x={160} y={122} width={22} height={42} rx={4} fill={woodD(u)} />
      <path d="M30 128 Q100 22 170 128" fill="none" stroke={wood(u)} strokeWidth={13} strokeLinecap="round" />
      {[56, 76, 100, 124, 144].map((x) => {
        const t = (x - 30) / 140;
        const y = (1 - t) * (1 - t) * 128 + 2 * (1 - t) * t * 22 + t * t * 128;
        return <line key={x} x1={x} y1={y + 4} x2={x} y2={126} stroke={c.a} strokeWidth={4} strokeLinecap="round" />;
      })}
      <Slab x={14} y={124} w={172} h={13} r={5} fill={c.b} u={u} />
      <Slab x={88} y={106} w={26} h={14} r={4} fill={c.c} u={u} />
      <circle cx={95} cy={123} r={4} fill={INK} /><circle cx={107} cy={123} r={4} fill={INK} />
    </g>
  ),

  roboarm: ({ c, u }) => (
    <g>
      <Ground w={70} />
      <Slab x={40} y={150} w={86} h={18} r={6} fill={wood(u)} u={u} />
      <line x1={72} y1={148} x2={58} y2={96} stroke={c.a} strokeWidth={15} strokeLinecap="round" />
      <line x1={58} y1={96} x2={118} y2={64} stroke={c.b} strokeWidth={13} strokeLinecap="round" />
      <line x1={64} y1={146} x2={52} y2={104} stroke={CREAM} strokeOpacity=".65" strokeWidth={4} strokeLinecap="round" />
      <circle cx={72} cy={150} r={11} fill={INK} /><circle cx={72} cy={150} r={5} fill={CREAM} />
      <circle cx={58} cy={96} r={10} fill={INK} /><circle cx={58} cy={96} r={4} fill={CREAM} />
      <circle cx={118} cy={64} r={9} fill={INK} />
      <path d="M118 64 l22 14 M118 64 l8 26" stroke={c.c} strokeWidth={8} strokeLinecap="round" />
      <rect x={146} y={132} width={26} height={30} rx={5} fill={c.c} opacity=".9" />
      <rect x={150} y={118} width={18} height={14} rx={3} fill={c.a} opacity=".8" />
      <path d="M126 150 q16 -10 20 -2" stroke={INK} strokeOpacity=".35" strokeWidth={3} fill="none" />
    </g>
  ),

  windmill: ({ c, u }) => (
    <g>
      <Ground w={60} />
      <polygon points="84,82 116,82 126,164 74,164" fill={wood(u)} />
      <polygon points="84,82 116,82 126,164 74,164" fill={gloss(u)} />
      <rect x={92} y={128} width={16} height={36} rx={8} fill={c.b} />
      <rect x={88} y={96} width={24} height={16} rx={4} fill="#bcd6e6" />
      {[0, 90, 180, 270].map((a, i) => (
        <g key={a} transform={`rotate(${a + 14} 100 70)`}>
          <rect x={96} y={14} width={8} height={56} rx={3} fill={woodD(u)} />
          <rect x={104} y={16} width={22} height={40} rx={3} fill={i % 2 ? c.a : CREAM} stroke={woodD(u)} strokeWidth={2} />
        </g>
      ))}
      <circle cx={100} cy={70} r={9} fill={c.c} />
      <circle cx={100} cy={70} r={3.4} fill={INK} />
    </g>
  ),

  robot: ({ c, u }) => (
    <g>
      <Ground w={58} />
      <line x1={100} y1={24} x2={100} y2={40} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle cx={100} cy={22} r={7} fill={c.c} />
      <Slab x={64} y={38} w={72} h={54} r={14} fill={c.a} u={u} />
      <rect x={72} y={50} width={56} height={26} rx={9} fill={INK} />
      <circle cx={88} cy={63} r={6} fill="#7fd6ff" /><circle cx={112} cy={63} r={6} fill="#7fd6ff" />
      <rect x={54} y={52} width={10} height={22} rx={5} fill={c.b} /><rect x={136} y={52} width={10} height={22} rx={5} fill={c.b} />
      <Slab x={58} y={98} w={84} h={58} r={12} fill={c.b} u={u} />
      <rect x={72} y={110} width={56} height={30} rx={7} fill={CREAM} opacity=".85" />
      <circle cx={86} cy={125} r={5} fill={c.a} /><circle cx={100} cy={125} r={5} fill={c.c} /><circle cx={114} cy={125} r={5} fill={c.a} />
      <rect x={34} y={102} width={22} height={12} rx={6} fill={c.a} /><rect x={144} y={102} width={22} height={12} rx={6} fill={c.a} />
      <rect x={72} y={158} width={18} height={16} rx={5} fill={INK} /><rect x={110} y={158} width={18} height={16} rx={5} fill={INK} />
    </g>
  ),

  microscope: ({ c, u }) => (
    <g>
      <Ground w={62} />
      <Slab x={56} y={158} w={92} h={14} r={7} fill={c.a} u={u} />
      <path d="M126 160 C162 146 168 84 130 54" fill="none" stroke={c.a} strokeWidth={14} strokeLinecap="round" />
      <g transform="rotate(-14 100 84)">
        <Slab x={88} y={36} w={24} h={70} r={6} fill={c.b} u={u} />
        <rect x={92} y={22} width={16} height={16} rx={3} fill={INK} />
        <rect x={95} y={104} width={10} height={14} rx={2} fill={INK} />
      </g>
      <Slab x={66} y={128} w={72} h={9} r={4} fill={wood(u)} u={u} />
      <rect x={84} y={122} width={34} height={6} rx={2} fill={CREAM} />
      <circle cx={138} cy={112} r={7} fill={c.c} /><circle cx={138} cy={112} r={2.6} fill={INK} />
    </g>
  ),

  flasks: ({ c, u, label }) => (
    <g>
      <Ground w={76} />
      {label === "volcano" && (
        <g>
          <polygon points="26,166 70,92 114,166" fill="#9c6b45" />
          <polygon points="26,166 70,92 114,166" fill={gloss(u)} />
          <path d="M58 98 q12 -10 24 0 l-6 10 h-12z" fill={c.a} />
          <circle cx={62} cy={82} r={7} fill={c.a} /><circle cx={78} cy={70} r={5} fill={c.b} /><circle cx={70} cy={58} r={4} fill={c.a} />
        </g>
      )}
      <path d="M118 52 h24 v36 L170 148 a10 10 0 0 1 -9 16 H99 a10 10 0 0 1 -9 -16 L118 88z" fill="#dff1fb" opacity=".85" stroke={INK} strokeOpacity=".25" strokeWidth={2} />
      <path d="M104 132 L118 106 h24 L156 132 L170 150 a10 10 0 0 1 -9 14 H99 a10 10 0 0 1 -9 -14z" fill={c.a} opacity=".9" />
      <rect x={114} y={46} width={32} height={9} rx={4.5} fill={wood(u)} />
      {[[130, 138, 5], [146, 148, 4], [122, 150, 3.4], [136, 120, 3]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={CREAM} opacity=".75" />)}
      {label !== "volcano" && (
        <g>
          <rect x={26} y={100} width={46} height={64} rx={7} fill="#dff1fb" opacity=".85" stroke={INK} strokeOpacity=".25" strokeWidth={2} />
          <rect x={26} y={126} width={46} height={38} rx={6} fill={c.b} opacity=".92" />
          <rect x={22} y={96} width={54} height={8} rx={4} fill="#dff1fb" stroke={INK} strokeOpacity=".25" strokeWidth={2} />
        </g>
      )}
      <rect x={82} y={96} width={14} height={68} rx={7} fill="#dff1fb" opacity=".85" stroke={INK} strokeOpacity=".25" strokeWidth={2} />
      <rect x={82} y={130} width={14} height={34} rx={7} fill={c.c} />
    </g>
  ),

  weather: ({ c, u }) => (
    <g>
      <Ground w={70} />
      <Slab x={30} y={150} w={140} h={16} r={7} fill={wood(u)} u={u} />
      <rect x={46} y={46} width={18} height={92} rx={9} fill={CREAM} stroke={INK} strokeOpacity=".2" strokeWidth={2} />
      <rect x={52} y={80} width={6} height={58} rx={3} fill={c.a} />
      <circle cx={55} cy={146} r={13} fill={c.a} />
      <circle cx={126} cy={58} r={22} fill="#f2b632" />
      <g fill={CREAM}><circle cx={112} cy={78} r={14} /><circle cx={132} cy={74} r={17} /><circle cx={150} cy={84} r={12} /><rect x={108} y={80} width={50} height={16} rx={8} /></g>
      <line x1={120} y1={158} x2={120} y2={108} stroke={INK} strokeOpacity=".7" strokeWidth={4} />
      <polygon points="120,104 156,116 120,126" fill={c.b} />
      <circle cx={120} cy={104} r={4} fill={c.c} />
    </g>
  ),

  telescope: ({ c, u }) => (
    <g>
      <Ground w={60} />
      <line x1={100} y1={104} x2={58} y2={172} stroke={woodD(u)} strokeWidth={7} strokeLinecap="round" />
      <line x1={100} y1={104} x2={142} y2={172} stroke={woodD(u)} strokeWidth={7} strokeLinecap="round" />
      <line x1={100} y1={104} x2={100} y2={176} stroke={wood(u)} strokeWidth={7} strokeLinecap="round" />
      <g transform="rotate(-26 100 100)">
        <Slab x={36} y={86} w={104} h={26} r={7} fill={c.a} u={u} />
        <rect x={52} y={84} width={8} height={30} fill={c.b} /><rect x={88} y={84} width={8} height={30} fill={c.b} />
        <rect x={140} y={92} width={18} height={14} rx={3} fill={INK} />
        <rect x={20} y={80} width={20} height={38} rx={6} fill={INK} />
        <ellipse cx={22} cy={99} rx={4} ry={15} fill="#8fd0ee" />
      </g>
      <circle cx={100} cy={104} r={8} fill={c.c} />
    </g>
  ),

  plant: ({ c, u }) => (
    <g>
      <Ground w={60} />
      <path d="M62 116 H138 L128 166 a8 8 0 0 1 -8 6 H80 a8 8 0 0 1 -8 -6z" fill={c.a} />
      <path d="M62 116 H138 L128 166 a8 8 0 0 1 -8 6 H80 a8 8 0 0 1 -8 -6z" fill={gloss(u)} />
      <rect x={58} y={108} width={84} height={14} rx={7} fill={c.a} />
      <ellipse cx={100} cy={112} rx={36} ry={6} fill="#6b4a33" />
      <path d="M100 112 C100 90 98 76 100 58" stroke="#3f8a5f" strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M100 82 C80 82 68 70 66 56 C84 56 98 66 100 82z" fill="#58b27a" />
      <path d="M100 66 C118 66 130 56 134 42 C116 42 102 50 100 66z" fill={c.c} />
      <path d="M100 96 C116 98 128 90 132 78 C116 76 104 82 100 96z" fill="#6cc48b" />
      <rect x={146} y={112} width={30} height={46} rx={4} fill={CREAM} />
      <rect x={146} y={112} width={30} height={14} rx={4} fill={c.b} />
      <circle cx={161} cy={142} r={7} fill={c.c} />
    </g>
  ),

  magtiles: ({ c, u }) => (
    <g>
      <Ground w={76} />
      {[
        { p: "66,152 134,152 134,92 66,92", f: c.a, o: 0.86 },
        { p: "58,96 142,96 100,40", f: c.b, o: 0.88 },
        { p: "138,152 176,152 176,114 138,114", f: c.c, o: 0.88 },
        { p: "22,152 60,152 60,114 22,114", f: c.c, o: 0.88 },
        { p: "26,114 60,114 43,84", f: c.a, o: 0.85 },
      ].map((t, i) => (
        <g key={i}>
          <polygon points={t.p} fill={t.f} opacity={t.o} stroke={CREAM} strokeWidth={4} strokeLinejoin="round" />
          <polygon points={t.p} fill={gloss(u)} />
        </g>
      ))}
      <rect x={90} y={118} width={20} height={34} rx={3} fill={CREAM} opacity=".55" />
    </g>
  ),

  bricks: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <Brick x={24} y={134} w={72} fill={c.a} studs={4} u={u} />
      <Brick x={100} y={134} w={76} fill={c.b} studs={4} u={u} />
      <Brick x={50} y={108} w={72} fill={c.c} studs={4} u={u} />
      <Brick x={126} y={108} w={44} fill={c.a} studs={2} u={u} />
      <Brick x={74} y={82} w={46} fill={c.b} studs={2} u={u} />
      <Brick x={76} y={56} w={22} fill={c.a} studs={1} u={u} />
    </g>
  ),

  digger: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <rect x={26} y={138} width={100} height={26} rx={13} fill={INK} />
      {[44, 70, 96, 112].map((x) => <circle key={x} cx={x} cy={151} r={6} fill={CREAM} opacity=".7" />)}
      <Slab x={36} y={110} w={80} h={32} r={7} fill={c.a} u={u} />
      <Slab x={42} y={78} w={42} h={36} r={7} fill={c.b} u={u} />
      <rect x={50} y={86} width={26} height={18} rx={3} fill="#bcd6e6" />
      <line x1={98} y1={116} x2={142} y2={64} stroke={c.a} strokeWidth={12} strokeLinecap="round" />
      <line x1={142} y1={64} x2={170} y2={124} stroke={c.b} strokeWidth={11} strokeLinecap="round" />
      <path d="M160 120 h26 l-6 24 h-22z" fill={c.c} />
      <circle cx={142} cy={64} r={7} fill={INK} /><circle cx={142} cy={64} r={3} fill={CREAM} />
    </g>
  ),

  foamblocks: ({ c, u }) => (
    <g>
      <Ground w={78} />
      <Slab x={26} y={110} w={66} h={58} r={18} fill={c.a} u={u} />
      <circle cx={59} cy={139} r={13} fill={CREAM} opacity=".55" />
      <Slab x={98} y={110} w={76} h={58} r={18} fill={c.b} u={u} />
      <polygon points={starPoints(136, 139, 15)} fill={CREAM} opacity=".6" />
      <Slab x={58} y={52} w={84} h={58} r={18} fill={c.c} u={u} />
      <polygon points="100,66 120,98 80,98" fill={CREAM} opacity=".6" />
    </g>
  ),

  castle: ({ c, u }) => (
    <g>
      <Ground w={80} />
      <rect x={34} y={112} width={132} height={52} rx={4} fill={wood(u)} />
      {[[26, 64, 38], [136, 64, 38], [82, 48, 36]].map(([x, y, w], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={(i === 2 ? 116 : 100)} rx={3} fill={wood(u)} />
          <rect x={x} y={y} width={w} height={(i === 2 ? 116 : 100)} rx={3} fill={gloss(u)} />
          {[0, 1, 2].map((k) => <rect key={k} x={x + 2 + k * ((w - 4) / 3)} y={y - 9} width={(w - 4) / 3 - 3} height={11} rx={1.5} fill={woodD(u)} />)}
        </g>
      ))}
      <path d="M88 164 v-22 a12 12 0 0 1 24 0 v22z" fill={INK} opacity=".75" />
      <line x1={100} y1={46} x2={100} y2={20} stroke={INK} strokeWidth={2.4} />
      <polygon points="100,20 124,28 100,36" fill={c.a} />
      <line x1={45} y1={62} x2={45} y2={40} stroke={INK} strokeWidth={2.4} />
      <polygon points="45,40 65,47 45,54" fill={c.b} />
      <line x1={155} y1={62} x2={155} y2={40} stroke={INK} strokeWidth={2.4} />
      <polygon points="155,40 175,47 155,54" fill={c.c} />
      {[78, 100, 122, 144].map((y) => <line key={y} x1={34} y1={y} x2={166} y2={y} stroke={woodD(u)} strokeOpacity=".35" strokeWidth={2} />)}
      <rect x={42} y={86} width={8} height={16} rx={4} fill={INK} opacity=".6" /><rect x={150} y={86} width={8} height={16} rx={4} fill={INK} opacity=".6" />
    </g>
  ),

  tangram: ({ c, u }) => (
    <g>
      <Ground w={74} />
      {[
        { p: "30,52 94,52 30,116", f: c.a },
        { p: "104,52 168,52 168,116", f: c.b },
        { p: "100,112 132,144 100,176 68,144", f: c.c },
        { p: "40,126 76,126 58,160", f: "#f2b632" },
        { p: "134,126 172,126 172,164 150,164", f: "#5fb39a" },
        { p: "26,136 40,170 12,170", f: c.b },
        { p: "136,158 160,158 148,176", f: c.a },
      ].map((t, i) => (
        <g key={i}>
          <polygon points={t.p} fill={t.f} stroke={CREAM} strokeWidth={2.5} strokeLinejoin="round" />
          <polygon points={t.p} fill={gloss(u)} />
        </g>
      ))}
    </g>
  ),

  rc: ({ c, u, label }) => {
    const big = label === "crawler";
    const truck = label === "truck";
    const r = big ? 17 : truck ? 14 : 11;
    return (
      <g>
        <Ground w={80} />
        <g transform="translate(0 -4)">
          {truck ? (
            <g>
              <Slab x={30} y={96} w={52} h={46} r={9} fill={c.a} u={u} />
              <rect x={40} y={104} width={32} height={18} rx={4} fill="#bcd6e6" />
              <Slab x={84} y={110} w={72} h={32} r={5} fill={c.b} u={u} />
              <rect x={22} y={132} width={140} height={12} rx={5} fill={INK} opacity=".85" />
            </g>
          ) : (
            <g>
              <path d={big ? "M26 134 L38 98 H124 L144 134z" : "M22 136 L44 110 H112 L150 124 L164 136z"} fill={c.a} />
              <path d={big ? "M26 134 L38 98 H124 L144 134z" : "M22 136 L44 110 H112 L150 124 L164 136z"} fill={gloss(u)} />
              <path d={big ? "M48 106 H112 L124 128 H40z" : "M56 114 H104 L130 126 H48z"} fill="#bcd6e6" />
              {big && <path d="M36 98 q40 -22 92 0" fill="none" stroke={INK} strokeWidth={4} />}
              <rect x={20} y={130} width={146} height={12} rx={5} fill={INK} opacity=".85" />
              {!big && <rect x={14} y={104} width={26} height={6} rx={2} fill={c.b} />}
            </g>
          )}
          <Wheel x={big ? 52 : 52} y={146} r={r} hub={c.b} />
          <Wheel x={big ? 126 : 130} y={146} r={r} hub={c.b} />
        </g>
        <g transform="rotate(-8 168 140)">
          <rect x={152} y={118} width={36} height={46} rx={9} fill={c.c} />
          <rect x={152} y={118} width={36} height={46} rx={9} fill={gloss(u)} />
          <circle cx={163} cy={136} r={5} fill={INK} /><circle cx={178} cy={136} r={5} fill={INK} />
          <rect x={160} y={148} width={20} height={6} rx={3} fill={CREAM} opacity=".8" />
          <line x1={170} y1={118} x2={170} y2={92} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </g>
      </g>
    );
  },

  drone: ({ c, u, label }) => {
    const heli = label === "heli";
    return (
      <g>
        <Ground w={52} y={176} />
        {heli ? (
          <g>
            <ellipse cx={100} cy={52} rx={74} ry={6} fill={INK} opacity=".35" />
            <rect x={96} y={52} width={8} height={26} fill={INK} opacity=".7" />
            <path d="M60 112 q0 -34 44 -34 q36 0 46 20 l30 -4 v12 l-28 6 q-8 22 -42 22 q-50 0 -50 -22z" fill={c.a} />
            <path d="M60 112 q0 -34 44 -34 q36 0 46 20 l30 -4 v12 l-28 6 q-8 22 -42 22 q-50 0 -50 -22z" fill={gloss(u)} />
            <path d="M78 104 q4 -14 28 -14 q18 0 24 12z" fill="#bcd6e6" />
            <ellipse cx={176} cy={96} rx={3} ry={16} fill={INK} opacity=".7" />
            <line x1={74} y1={150} x2={134} y2={150} stroke={INK} strokeWidth={4} strokeLinecap="round" />
            <line x1={86} y1={134} x2={80} y2={150} stroke={INK} strokeWidth={3} /><line x1={122} y1={134} x2={128} y2={150} stroke={INK} strokeWidth={3} />
            <circle cx={74} cy={116} r={5} fill={c.b} />
          </g>
        ) : (
          <g>
            {[[44, 78], [156, 78], [54, 132], [146, 132]].map(([x, y], i) => (
              <g key={i}>
                <line x1={100} y1={106} x2={x} y2={y} stroke={INK} strokeWidth={7} strokeLinecap="round" />
                <ellipse cx={x} cy={y - 6} rx={24} ry={5} fill={c.b} opacity=".55" />
                <circle cx={x} cy={y} r={7} fill={INK} />
              </g>
            ))}
            <Slab x={78} y={92} w={44} h={28} r={9} fill={c.a} u={u} />
            <circle cx={100} cy={126} r={8} fill={INK} /><circle cx={100} cy={126} r={3.4} fill="#7fd6ff" />
            <circle cx={100} cy={106} r={5} fill={c.c} />
          </g>
        )}
      </g>
    );
  },

  boat: ({ c, u }) => (
    <g>
      <ellipse cx={100} cy={160} rx={92} ry={22} fill={c.b} opacity=".3" />
      <path d="M22 108 H178 L152 150 H50z" fill={c.a} />
      <path d="M22 108 H178 L152 150 H50z" fill={gloss(u)} />
      <path d="M32 122 H168 L162 132 H40z" fill={CREAM} opacity=".9" />
      <Slab x={78} y={72} w={64} h={38} r={8} fill={CREAM} u={u} />
      {[88, 106, 124].map((x) => <rect key={x} x={x} y={82} width={12} height={14} rx={3} fill="#7fb6d6" />)}
      <line x1={110} y1={72} x2={110} y2={38} stroke={INK} strokeWidth={3} />
      <polygon points="110,38 136,46 110,54" fill={c.c} />
      <path d="M14 156 q18 -9 36 0 t36 0 t36 0 t36 0 t36 0" fill="none" stroke={CREAM} strokeWidth={5} strokeLinecap="round" />
    </g>
  ),

  scale: ({ c, u }) => (
    <g>
      <Ground w={66} />
      <Slab x={64} y={156} w={72} h={14} r={7} fill={wood(u)} u={u} />
      <rect x={95} y={52} width={10} height={106} rx={5} fill={wood(u)} />
      <circle cx={100} cy={52} r={10} fill={c.a} />
      <g transform="rotate(-7 100 52)">
        <rect x={34} y={48} width={132} height={8} rx={4} fill={woodD(u)} />
        <path d="M44 56 L30 104 M44 56 L58 104" stroke={INK} strokeOpacity=".4" strokeWidth={2} />
        <path d="M156 56 L142 104 M156 56 L170 104" stroke={INK} strokeOpacity=".4" strokeWidth={2} />
        <path d="M22 104 h44 a22 12 0 0 1 -44 0z" fill={c.b} />
        <path d="M134 104 h44 a22 12 0 0 1 -44 0z" fill={c.c} />
        <Slab x={30} y={80} w={28} h={24} r={4} fill={c.a} u={u} />
        <Slab x={146} y={92} w={18} h={12} r={3} fill={c.a} u={u} />
      </g>
    </g>
  ),
};

