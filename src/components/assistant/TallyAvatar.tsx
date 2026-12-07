"use client";

import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useFinePointer, useReducedMotion } from "@/hooks/useMediaQuery";
import { onMouth } from "@/lib/assistant/lips";

export type TallyState = "idle" | "listening" | "thinking" | "speaking";
export type TallyMood = "happy" | "oops" | "calm";

type Face = "smile" | "grin" | "talk" | "listen" | "think" | "oops";

const faceFor = (state: TallyState, mood: TallyMood): Face => {
  if (state === "speaking") return "talk";
  if (state === "listening") return "listen";
  if (state === "thinking") return "think";
  return mood === "oops" ? "oops" : mood === "happy" ? "grin" : "smile";
};

/**
 * Tally, the shop's guide: a little toy-pilot in a yellow helmet and a headset, with a spring antenna on top. What
 * she does follows what the conversation is doing: listening (head tilted toward you, eyes wide, the headset lights
 * and the antenna glow), thinking (eyes up and away, the antenna blinks, a thought bubble), speaking (the mouth
 * follows her voice word by word, a small nod, the antenna wiggles) or resting (a smile, breathing, an occasional blink). On desktop
 * her eyes follow the pointer. All motion is CSS driven by data attributes on the <svg> (see `.tally` in globals.css),
 * so React only flips an attribute; it all stops for people who ask their device for less motion (she then keeps one
 * open mouth while she speaks). The mouth shape of the moment comes from lips.ts, which follows her voice.
 *
 * To change how she looks, this is the only file that draws her. The coordinates are one 320 x 360 picture.
 */
export function TallyAvatar({
  state = "idle",
  mood = "happy",
  crop = "full",
  still = false,
  watch = true,
  className,
  label,
}: {
  state?: TallyState;
  mood?: TallyMood;
  /** "head" frames the face, helmet and headset only, for small sizes */
  crop?: "full" | "head";
  /** no idle motion (for tiny pictures next to messages) */
  still?: boolean;
  /** the eyes follow the pointer (mouse and pen only) */
  watch?: boolean;
  className?: string;
  /** spoken name for screen readers; leave out when a visible label sits next to it */
  label?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const face = faceFor(state, mood);
  const talking = state === "speaking";
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;

  // the eyes look toward the pointer: a few pixels of travel, written straight to the element so nothing re-renders
  useEffect(() => {
    const svg = ref.current;
    if (!svg || !watch || still || !fine || reduced) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = svg.getBoundingClientRect();
        if (!box.width) return;
        const dx = e.clientX - (box.left + box.width / 2);
        const dy = e.clientY - (box.top + box.height * 0.45);
        const reach = Math.max(1, Math.hypot(dx, dy));
        const pull = Math.min(1, reach / 240);
        svg.style.setProperty("--lx", ((dx / reach) * 5 * pull).toFixed(2));
        svg.style.setProperty("--ly", ((dy / reach) * 4 * pull).toFixed(2));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [watch, still, fine, reduced]);

  // While she speaks the mouth is shaped by her voice (lips.ts says which of four shapes, written straight on the svg
  // so nothing re-renders). A still picture and people who asked for less motion get no shapes: CSS gives them one
  // steady open mouth. Before the first paint, so the mouth never shows the wrong shape for a moment.
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg || !talking || still || reduced) return;
    const stop = onMouth((mouth) => svg.setAttribute("data-mouth", mouth));
    return () => {
      stop();
      svg.removeAttribute("data-mouth");
    };
  }, [talking, still, reduced]);

  return (
    <svg
      ref={ref}
      viewBox={crop === "head" ? "24 0 272 272" : "0 0 320 360"}
      className={cn("tally block h-auto w-full", className)}
      data-state={state}
      data-face={face}
      data-still={still || undefined}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        <radialGradient id={id("peach")} cx="0.4" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#fff2e0" />
          <stop offset="0.5" stopColor="#ffdcb8" />
          <stop offset="1" stopColor="#f3b98b" />
        </radialGradient>
        <linearGradient id={id("helmet")} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#ffdc82" />
          <stop offset="0.55" stopColor="#f4b643" />
          <stop offset="1" stopColor="#d98f1f" />
        </linearGradient>
        <linearGradient id={id("clay")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ea7a62" />
          <stop offset="1" stopColor="#b04733" />
        </linearGradient>
        <linearGradient id={id("sage")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a7c9b3" />
          <stop offset="1" stopColor="#6c927c" />
        </linearGradient>
        <linearGradient id={id("eye")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34487f" />
          <stop offset="1" stopColor="#0f1830" />
        </linearGradient>
        <linearGradient id={id("iris")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4fc3cc" stopOpacity="0" />
          <stop offset="1" stopColor="#5fd0d4" stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id={id("blush")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f06f5c" stopOpacity="0.6" />
          <stop offset="1" stopColor="#f06f5c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("under")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9a5326" stopOpacity="0.32" />
          <stop offset="1" stopColor="#9a5326" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("chin")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.7" stopColor="#b8683a" stopOpacity="0" />
          <stop offset="1" stopColor="#b8683a" stopOpacity="0.3" />
        </linearGradient>
        <radialGradient id={id("drop")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#3a2410" stopOpacity="0.34" />
          <stop offset="1" stopColor="#3a2410" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id("face")}>
          <ellipse cx="160" cy="150" rx="106" ry="100" />
        </clipPath>
        <clipPath id={id("eye-l")}>
          <ellipse cx="121" cy="170" rx="21" ry="26" />
        </clipPath>
        <clipPath id={id("eye-r")}>
          <ellipse cx="199" cy="170" rx="21" ry="26" />
        </clipPath>
      </defs>

      {/* shoulders, collar and bow tie */}
      <g className="tally-body">
        <path d="M72 366C72 312 102 262 160 262C218 262 248 312 248 366Z" fill={url("sage")} />
        <path d="M96 318C84 332 77 350 76 380" fill="none" stroke="#7ba08a" strokeWidth="27" strokeLinecap="round" />
        <path d="M224 318C236 332 243 350 244 380" fill="none" stroke="#7ba08a" strokeWidth="27" strokeLinecap="round" />
        <path d="M104 304C96 322 92 340 92 366" fill="none" stroke="#5d826c" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
        <path d="M216 304C224 322 228 340 228 366" fill="none" stroke="#5d826c" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
        <ellipse cx="160" cy="264" rx="46" ry="14" fill="#fff4e2" />
        <path d="M160 274L134 260V288Z" fill={url("clay")} />
        <path d="M160 274L186 260V288Z" fill={url("clay")} />
        <circle cx="160" cy="274" r="8.5" fill="#c8553d" />
        <circle cx="157.5" cy="271.5" r="2.6" fill="#fff" opacity="0.5" />
      </g>

      <g className="tally-head">
        {/* head, the shadow under the helmet and the cheeks */}
        <ellipse cx="160" cy="254" rx="78" ry="17" fill={url("drop")} />
        <ellipse cx="160" cy="150" rx="106" ry="100" fill={url("peach")} />
        <ellipse cx="160" cy="150" rx="106" ry="100" fill={url("chin")} />
        <g clipPath={url("face")}>
          <path d="M40 114Q160 150 280 114L280 168Q160 190 40 168Z" fill={url("under")} />
        </g>
        <ellipse className="tally-blush" cx="94" cy="203" rx="19" ry="12.5" fill={url("blush")} />
        <ellipse className="tally-blush" cx="226" cy="203" rx="19" ry="12.5" fill={url("blush")} />

        {/* helmet: a glossy dome with a band and a star badge */}
        <path d="M59.6 118A106 100 0 0 1 260.4 118Q160 140 59.6 118Z" fill={url("helmet")} />
        <path d="M59.6 118Q160 140 260.4 118" fill="none" stroke="#b9442f" strokeWidth="10" strokeLinecap="round" />
        <path d="M59.6 118Q160 140 260.4 118" fill="none" stroke="#e0705a" strokeWidth="6" strokeLinecap="round" />
        <path d="M82 96Q98 64 146 58" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="9" strokeLinecap="round" />
        <circle cx="164" cy="56" r="4" fill="#fff" opacity="0.7" />
        <circle cx="160" cy="97" r="14" fill="#b9442f" />
        <circle cx="160" cy="96" r="14" fill={url("clay")} />
        <path d="M160 86l3.2 7 7.4.8-5.5 5 1.6 7.3-6.7-3.8-6.7 3.8 1.6-7.3-5.5-5 7.4-.8z" fill="#fff4e2" />

        {/* eyes: big and glossy */}
        <g className="tally-eye">
          <g className="tally-iris">
            <ellipse cx="121" cy="170" rx="21" ry="26" fill={url("eye")} />
            <g clipPath={url("eye-l")}>
              <ellipse cx="121" cy="190" rx="21" ry="14" fill={url("iris")} />
            </g>
            <circle cx="113" cy="159" r="8.5" fill="#fff" />
            <circle cx="130" cy="182" r="4" fill="#fff" opacity="0.92" />
            <circle cx="126" cy="156" r="2.2" fill="#fff" opacity="0.8" />
          </g>
        </g>
        <g className="tally-eye">
          <g className="tally-iris">
            <ellipse cx="199" cy="170" rx="21" ry="26" fill={url("eye")} />
            <g clipPath={url("eye-r")}>
              <ellipse cx="199" cy="190" rx="21" ry="14" fill={url("iris")} />
            </g>
            <circle cx="191" cy="159" r="8.5" fill="#fff" />
            <circle cx="208" cy="182" r="4" fill="#fff" opacity="0.92" />
            <circle cx="204" cy="156" r="2.2" fill="#fff" opacity="0.8" />
          </g>
        </g>

        {/* brows */}
        <path className="tally-brow tally-brow-l" d="M98 140Q118 130 140 137" fill="none" stroke="#8a5535" strokeWidth="5" strokeLinecap="round" />
        <path className="tally-brow tally-brow-r" d="M180 137Q202 130 222 140" fill="none" stroke="#8a5535" strokeWidth="5" strokeLinecap="round" />

        {/* nose */}
        <ellipse cx="160" cy="192" rx="5" ry="3.4" fill="#e39367" />

        {/* mouth: one shape is shown at a time (data-face; while speaking data-mouth: m closed, a open, e wide, o round) */}
        <g className="tally-m tally-m-smile">
          <path d="M143 207Q160 224 177 207" fill="none" stroke="#5a2e1e" strokeWidth="4.6" strokeLinecap="round" />
        </g>
        <g className="tally-m tally-m-grin">
          <path d="M141 206Q160 214 179 206Q177 232 160 233Q143 232 141 206Z" fill="#5a1f22" />
          <path d="M146 207Q160 212 174 207L173 213Q160 217 147 213Z" fill="#fff" />
          <path d="M150 224Q160 217 170 224Q160 234 150 224Z" fill="#ef8b7b" />
          <path d="M141 206Q160 214 179 206" fill="none" stroke="#5a2e1e" strokeWidth="4" strokeLinecap="round" />
        </g>
        <g className="tally-m tally-m-listen">
          <path d="M146 207Q160 213 174 207Q172 224 160 225Q148 224 146 207Z" fill="#5a1f22" />
          <path d="M153 218Q160 213 167 218Q160 226 153 218Z" fill="#ef8b7b" />
          <path d="M146 207Q160 213 174 207" fill="none" stroke="#5a2e1e" strokeWidth="3.8" strokeLinecap="round" />
        </g>
        <g className="tally-m tally-m-think">
          <path d="M147 215Q153 208 160 214T173 212" fill="none" stroke="#5a2e1e" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <g className="tally-m tally-m-oops">
          <path d="M146 222Q160 206 174 222" fill="none" stroke="#5a2e1e" strokeWidth="4.6" strokeLinecap="round" />
        </g>
        <g className="tally-m tally-v tally-v-a">
          <path d="M144 206Q160 211 176 206Q182 230 160 234Q138 230 144 206Z" fill="#5a1f22" />
          <path d="M150 224Q160 217 170 224Q160 235 150 224Z" fill="#ef8b7b" />
          <path d="M144 206Q160 211 176 206" fill="none" stroke="#5a2e1e" strokeWidth="3.8" strokeLinecap="round" />
        </g>
        <g className="tally-m tally-v tally-v-o">
          <ellipse cx="160" cy="218" rx="10" ry="12" fill="#5a1f22" />
          <ellipse cx="160" cy="224" rx="5.4" ry="3.6" fill="#ef8b7b" />
          <ellipse cx="160" cy="218" rx="10" ry="12" fill="none" stroke="#5a2e1e" strokeWidth="3.4" />
        </g>
        <g className="tally-m tally-v tally-v-e">
          <path d="M139 208Q160 205 181 208Q174 224 160 224Q146 224 139 208Z" fill="#5a1f22" />
          <path d="M146 209Q160 207 174 209L173 213Q160 211 147 213Z" fill="#fff" />
          <path d="M139 208Q160 205 181 208" fill="none" stroke="#5a2e1e" strokeWidth="3.8" strokeLinecap="round" />
        </g>
        <g className="tally-m tally-v tally-v-m">
          <path d="M144 211Q160 219 176 211" fill="none" stroke="#5a2e1e" strokeWidth="4.6" strokeLinecap="round" />
        </g>

        {/* the headset: two ear cups with a light in each, and a microphone on a boom */}
        <rect x="30" y="126" width="46" height="80" rx="23" fill="#9c3a29" />
        <rect x="30" y="120" width="46" height="80" rx="23" fill={url("clay")} />
        <rect x="39" y="136" width="28" height="48" rx="14" fill="#fdf0da" />
        <rect className="tally-led" x="43" y="141" width="20" height="38" rx="10" fill="none" stroke="#e3a53b" strokeWidth="3.6" />
        <rect x="244" y="126" width="46" height="80" rx="23" fill="#9c3a29" />
        <rect x="244" y="120" width="46" height="80" rx="23" fill={url("clay")} />
        <rect x="253" y="136" width="28" height="48" rx="14" fill="#fdf0da" />
        <rect className="tally-led" x="257" y="141" width="20" height="38" rx="10" fill="none" stroke="#e3a53b" strokeWidth="3.6" />
        <path d="M40 198C40 236 74 252 108 242" fill="none" stroke="#1b2742" strokeWidth="5" strokeLinecap="round" />
        <circle cx="118" cy="240" r="10" fill="#1b2742" />
        <circle className="tally-mic" cx="118" cy="240" r="6" fill="#f3b54a" />

        {/* the antenna: a spring and a light that shows what she is doing */}
        <ellipse cx="160" cy="51" rx="11" ry="5" fill="#b9442f" />
        <g className="tally-antenna">
          <path d="M160 48C151 45 151 41 160 39C169 37 169 33 160 31C151 29 151 26 160 24" fill="none" stroke="#1b2742" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle className="tally-bulb-glow" cx="160" cy="17" r="17" fill="#ffd36a" />
          <circle className="tally-bulb" cx="160" cy="17" r="10" fill={url("clay")} />
          <circle cx="156.5" cy="13.5" r="3" fill="#fff" opacity="0.8" />
        </g>
      </g>

      {/* a thought bubble while she thinks, a sweat drop when something did not work out */}
      <g className="tally-thought" fill="#fbf7ee">
        <circle cx="282" cy="86" r="4.5" />
        <circle cx="295" cy="64" r="6.5" />
        <circle cx="306" cy="34" r="9" />
      </g>
      <g className="tally-sweat">
        <path d="M290 62C290 62 279 78 279 86A11 11 0 0 0 301 86C301 78 290 62 290 62Z" fill="#cfe6f4" stroke="#5a8cb3" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M285 84Q285 90 290 92" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}
