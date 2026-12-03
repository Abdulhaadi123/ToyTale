"use client";

import { useRef } from "react";
import { ArrowDown } from "lucide-react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/scroll";
import { cn } from "@/lib/cn";
import { SPLIT_QUERY } from "@/lib/layout";
import { useChapterMarker } from "@/hooks/useChapterMarker";
import { useMediaQuery, useReducedMotion } from "@/hooks/useMediaQuery";
import { Button } from "@/components/ui/Button";
import { HandNote } from "@/components/ui/HandNote";

const BEATS = [
  {
    title: "Once there was a floor.",
    text: "Just a floor. Wide, empty and very patient. It had been waiting a long time for somebody to put something down.",
  },
  {
    title: "Then somebody put down a block.",
    text: "One block. No instructions, no batteries, no plot. Which, it turns out, is exactly how every story starts.",
  },
  {
    title: "The block found its friends.",
    text: "An arch. A rocket. A handful of planets. None of them knew what they were for, and everyone on the floor was delighted.",
  },
  {
    title: "And the floor became a world.",
    text: "That's the whole idea. A toy doesn't tell the story. It just clears the floor for one.",
  },
] as const;

const ARCS = [
  { r: 180, c: "#8fae9a" },
  { r: 232, c: "#c76a4d" },
  { r: 284, c: "#dfa63c" },
  { r: 336, c: "#efe3cb" },
  { r: 388, c: "#9bbdd3" },
];

// deterministic star field (no Math.random during render)
const STARS = Array.from({ length: 38 }, (_, i) => {
  const a = Math.sin(i * 91.7) * 10000;
  const b = Math.sin(i * 47.3 + 5) * 10000;
  const f = (n: number) => n - Math.floor(n);
  return {
    x: 40 + f(a) * 1520,
    y: 30 + f(b) * 420,
    s: 5 + f(a * 1.7) * 9,
    d: f(b * 2.1) * 4,
  };
});

/** 4-point sparkle at an absolute position (no transform attribute, so CSS animation can't clobber it). */
function sparkle(cx: number, cy: number, s: number) {
  const k = s * 0.28;
  const p = (x: number, y: number) => `${(cx + x).toFixed(1)} ${(cy + y).toFixed(1)}`;
  return `M${p(0, -s)}L${p(k, -k)}L${p(s, 0)}L${p(k, k)}L${p(0, s)}L${p(-k, k)}L${p(-s, 0)}L${p(-k, -k)}Z`;
}

function Cloud({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 200 100" className={className} style={style} aria-hidden="true">
      <g fill="#fbf7ee">
        <rect x="6" y="46" width="188" height="44" rx="22" />
        <circle cx="62" cy="46" r="30" />
        <circle cx="112" cy="36" r="38" />
        <circle cx="158" cy="50" r="26" />
      </g>
    </svg>
  );
}

/** Chapter 02 — Where the adventure begins. A scroll-scrubbed pop-up storybook. */
export function StoryChapter() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const split = useMediaQuery(SPLIT_QUERY, false);
  const narrow = useMediaQuery("(max-width: 767px)", false);
  // portrait phones get the tall, cropped scene with the caption on top; everything else the wide scene
  const compact = narrow && !split;
  useChapterMarker(sectionRef, 2, 7, "Where the adventure begins");

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section || reduce) return;
      const q = gsap.utils.selector(section);

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.8,
        },
      });

      // The world grows: the hills the hero left half-sunk rise back to full height.
      tl.fromTo(q("[data-hill2]"), { yPercent: (i: number) => 12 + i * 10 }, { yPercent: 0, duration: 10 }, 0);

      // Golden hour → sunset → night
      tl.to(q("[data-dusk]"), { opacity: 0, duration: 2.2 }, 5)
        .to(q("[data-sunset]"), { opacity: 1, duration: 2.6 }, 4.8)
        .to(q("[data-night]"), { opacity: 1, duration: 2.2 }, 7.4)
        .to(q("[data-sun]"), { y: "60vh", opacity: 0, duration: 3.6 }, 4.2)
        .to(q("[data-cloud]"), { opacity: 0.18, duration: 2 }, 7.4)
        .fromTo(q("[data-stars]"), { opacity: 0 }, { opacity: 1, duration: 1.8 }, 8)
        .fromTo(q("[data-moon]"), { yPercent: 140, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 2 }, 7.8);
      tl.to(q(".h-back"), { attr: { fill: "#2f4070" }, duration: 3 }, 6.6)
        .to(q(".h-mid"), { attr: { fill: "#2f5a4e" }, duration: 3 }, 6.6)
        .to(q(".h-trees"), { attr: { fill: "#1c3a31" }, duration: 3 }, 6.6)
        .to(q(".h-front"), { attr: { fill: "#1f4034" }, duration: 3 }, 6.6)
        .to(q(".h-front2"), { attr: { fill: "#14291f" }, duration: 3 }, 6.6);

      // Page 2: the block drops
      tl.fromTo(q("[data-block]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 2.5)
        .fromTo(q("[data-block]"), { y: -900 }, { y: 0, duration: 1.15, ease: "bounce.out" }, 2.5)
        .fromTo(q("[data-block-shadow]"), { scaleX: 0.2, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 1.1, transformOrigin: "50% 50%" }, 2.5);

      // Page 3: friends arrive
      q("[data-arc]").forEach((arc, i) => {
        tl.fromTo(
          arc.querySelectorAll("path"),
          { drawSVG: "0%" },
          { drawSVG: "100%", duration: 1.1, ease: "power1.inOut" },
          5.1 + i * 0.3
        );
      });
      tl.fromTo(
          q("[data-planet]"),
          { scale: 0, transformOrigin: "50% 50%" },
          { scale: 1, duration: 0.8, stagger: 0.22, ease: "back.out(2.2)" },
          6.1
        );

      // Page 4: lift-off
      tl.fromTo(q("[data-rocket]"), { autoAlpha: 0, y: 90 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "back.out(1.5)" }, 7.3)
        .fromTo(q("[data-flame]"), { scaleY: 0, transformOrigin: "50% 0%" }, { scaleY: 1, duration: 0.5 }, 8.6)
        .to(q("[data-rocket]"), { x: -300, y: -1150, rotate: 14, duration: 1.7, ease: "power2.in", transformOrigin: "50% 60%" }, 8.8)
        .fromTo(q("[data-trail]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.6, ease: "power2.in" }, 8.8);

      // Captions: each page fades in, then makes way for the next
      const caps = q("[data-cap]");
      const starts = [0, 2.35, 4.95, 7.45];
      caps.forEach((cap, i) => {
        if (i === 0) {
          gsap.set(cap, { autoAlpha: 1 });
        } else {
          tl.fromTo(cap, { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: "power2.out" }, starts[i]);
        }
        if (i < caps.length - 1) {
          tl.to(cap, { autoAlpha: 0, y: -46, duration: 0.45, ease: "power2.in" }, starts[i + 1] - 0.4);
        }
      });
      tl.fromTo(q("[data-scroll-note]"), { opacity: 1 }, { opacity: 0, duration: 0.8 }, 0.4);

      tl.to({}, { duration: 0.01 }, 10);
      ScrollTrigger.refresh();
    },
    { scope: sectionRef, dependencies: [reduce] }
  );

  const vb = compact ? "420 -70 760 1130" : "0 0 1600 900";
  const par = compact ? "xMidYMax meet" : "xMidYMax slice";
  // on wide screens the scene lives in the right 80% of the stage, so the caption never sits on the art
  const art = "absolute inset-y-0 right-0 h-full w-full split:w-[80%]";

  const beats = BEATS.map((b, i) => (
    <article
      key={b.title}
      data-cap
      className={cn(
        "rounded-[1.75rem] bg-paper p-6 text-ink shadow-lift ring-1 ring-ink/10 sm:rounded-[2rem] sm:p-8 [@media(max-height:620px)]:p-5",
        !reduce && "invisible col-start-1 row-start-1",
        !reduce && (compact ? "self-start" : "self-end")
      )}
      style={!reduce && i === 0 ? { visibility: "visible" } : undefined}
    >
      <div className="flex items-center justify-between gap-4">
        <p className="story-voice text-[1.3rem] leading-none text-clay-deep">
          Page {i + 1} of {BEATS.length}
        </p>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {BEATS.map((_, j) => (
            <span key={j} className={cn("h-2 rounded-full", j === i ? "w-6 bg-ink" : "w-2 bg-ink/20")} />
          ))}
        </div>
      </div>
      <h2 className="display-md mt-4 text-ink" style={{ "--fs": "clamp(1.6rem, 1.05rem + 1.35vw, 2.45rem)" } as React.CSSProperties}>
        {b.title}
      </h2>
      <p className="body mt-3 text-ink-soft [@media(max-height:520px)]:hidden">{b.text}</p>
      {i === BEATS.length - 1 && (
        <div className="pointer-events-auto mt-6">
          <Button
            variant="mustard"
            icon={<ArrowDown className="h-4 w-4" />}
            onClick={() => scrollToTarget("#chapter-3", { duration: 1.8 })}
          >
            Meet the cast
          </Button>
        </div>
      )}
    </article>
  ));

  return (
    <section
      ref={sectionRef}
      id="chapter-2"
      aria-label="Chapter 2: Where the adventure begins"
      className="relative bg-ink"
      style={{ height: reduce ? "auto" : "560svh" }}
    >
      <div className={reduce ? "relative h-[78svh] min-h-[26rem] overflow-hidden" : "sticky top-0 h-[100svh] overflow-hidden"}>
        {/* ---------- sky: golden hour → sunset → night ---------- */}
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(180deg, #a9cade 0%, #cfe0e1 38%, #f2e3c6 72%, #f6d9b4 100%)" }}
        />
        <div
          data-dusk
          className="absolute inset-0 opacity-50"
          style={{ background: "linear-gradient(180deg, #8d9fc4 0%, #d9a8a0 60%, #eeb98e 100%)" }}
        />
        <div
          data-sunset
          className="absolute inset-0 opacity-0"
          style={{ background: "linear-gradient(180deg, #5d5a96 0%, #c8697a 52%, #f2a65a 100%)" }}
        />
        <div
          data-night
          className="absolute inset-0 opacity-0"
          style={{ background: "linear-gradient(180deg, #0d1530 0%, #1b2742 58%, #34406a 100%)" }}
        />

        {/* stars + moon */}
        <svg
          data-stars
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMin slice"
          className="absolute inset-0 h-full w-full opacity-0"
          aria-hidden="true"
        >
          {STARS.map((s, i) => (
            <path
              key={i}
              d={sparkle(s.x, s.y, s.s)}
              fill="#fbf7ee"
              style={{
                animation: `twinkle ${2.6 + (i % 4) * 0.6}s ease-in-out ${s.d.toFixed(1)}s infinite`,
                transformBox: "fill-box",
                transformOrigin: "center",
              }}
            />
          ))}
        </svg>
        <div data-moon className="absolute right-[10%] top-[9%] opacity-0 sm:right-[14%]">
          <svg viewBox="-80 -80 160 160" className="h-24 w-24 sm:h-32 sm:w-32" aria-hidden="true">
            <path d="M0-70A70 70 0 1 0 0 70 56 56 0 1 1 0-70Z" fill="#fbf7ee" />
          </svg>
        </div>

        {/* sun (same place the hero left it) */}
        <div data-sun className="absolute right-[4%] top-[12%] split:right-[9%] split:top-[17%]">
          <div className="relative h-[30vmin] w-[30vmin]">
            <span className="absolute inset-0 rounded-full bg-mustard/20" />
            <span className="absolute inset-[11%] rounded-full bg-mustard/35" />
            <span className="absolute inset-[24%] rounded-full bg-mustard" />
          </div>
        </div>

        <div data-cloud className="absolute inset-x-0 top-[10%]">
          <Cloud className="absolute left-[56%] h-24 w-auto opacity-95 sm:h-32" style={{ animation: "bob 9s ease-in-out infinite" }} />
          <Cloud className="absolute left-[78%] top-14 h-16 w-auto opacity-80 sm:h-20" style={{ animation: "bob 11s ease-in-out infinite 1s" }} />
          <Cloud className="absolute left-[30%] top-24 h-14 w-auto opacity-70 sm:h-16" style={{ animation: "bob 13s ease-in-out infinite 2s" }} />
        </div>

        {/* ---------- back hill ---------- */}
        <div className="absolute inset-x-0 bottom-0 h-[52%]">
          <svg data-hill2 viewBox="0 0 1600 468" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path className="h-back" d="M0 120C220 40 420 60 640 130S1000 190 1220 110 1480 50 1600 100V468H0Z" fill="#9dbfd6" />
          </svg>
        </div>

        {/* ---------- scene: the rainbow and its planets ---------- */}
        <svg viewBox={vb} preserveAspectRatio={par} className={art} aria-hidden="true">
          <g fill="none" strokeLinecap="butt">
            {ARCS.map((a) => (
              <g key={a.r} data-arc>
                <path d={`M${800 - a.r} 667A${a.r} ${a.r} 0 0 1 ${800 + a.r} 667`} stroke="rgba(17,26,48,0.16)" strokeWidth="44" />
                <path d={`M${800 - a.r} 660A${a.r} ${a.r} 0 0 1 ${800 + a.r} 660`} stroke={a.c} strokeWidth="44" />
              </g>
            ))}
          </g>
          <g data-planet><circle cx="330" cy="380" r="24" fill="#c76a4d" /></g>
          <g data-planet>
            <circle cx="1290" cy="340" r="36" fill="#5a8cb3" />
            <ellipse cx="1290" cy="340" rx="62" ry="14" fill="none" stroke="#e3a53b" strokeWidth="7" transform="rotate(-18 1290 340)" />
          </g>
          <g data-planet><circle cx="500" cy="250" r="28" fill="#e3a53b" /></g>
          <g data-planet><circle cx="1090" cy="200" r="18" fill="#8aab94" /></g>
          <g data-planet><circle cx="210" cy="190" r="14" fill="#f1c1b0" /></g>
        </svg>

        {/* ---------- mid hill ---------- */}
        <div className="absolute inset-x-0 bottom-0 h-[52%]">
          <svg data-hill2 viewBox="0 0 1600 468" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ filter: "drop-shadow(0 -8px 12px rgba(27,39,66,0.18))" }} aria-hidden="true">
            <path className="h-mid" d="M0 150C200 80 380 100 560 145S900 195 1100 135 1440 100 1600 140V468H0Z" fill="#8aab94" />
            <g className="h-trees" fill="#3f6b57">
              <rect x="254" y="96" width="9" height="32" rx="3" />
              <circle cx="258" cy="84" r="26" />
              <rect x="1250" y="104" width="9" height="30" rx="3" />
              <circle cx="1254" cy="94" r="21" />
              <rect x="1334" y="112" width="8" height="26" rx="3" />
              <circle cx="1338" cy="104" r="17" />
            </g>
          </svg>
        </div>

        {/* ---------- rocket on its pad ---------- */}
        <svg viewBox={vb} preserveAspectRatio={par} className={cn(art, "overflow-visible")} aria-hidden="true">
          <path
            data-trail
            d="M1240 640C1200 400 1100 100 940 -520"
            fill="none"
            stroke="#fbf7ee"
            strokeOpacity="0.55"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <g transform="translate(1240 462)">
            <g data-rocket>
              <g data-flame>
                <path d="M-18 112C-12 152 0 172 0 196 0 172 12 152 18 112Z" fill="#f2a65a" />
                <path d="M-9 112C-6 138 0 150 0 164 0 150 6 138 9 112Z" fill="#f7d37a" />
              </g>
              <path d="M-36 -40C-36 -112 -10 -152 0 -172 10 -152 36 -112 36 -40Z" fill="#e6c493" />
              <path d="M-9 -150C-5 -160 0 -172 0 -172S5 -160 9 -150Z" fill="#c8553d" />
              <rect x="-36" y="-40" width="72" height="38" fill="#1b2742" />
              <rect x="-36" y="-2" width="72" height="36" fill="#dfa63c" />
              <rect x="-36" y="34" width="72" height="40" fill="#e6c493" />
              <circle cx="0" cy="54" r="11" fill="none" stroke="#c8553d" strokeWidth="4" />
              <rect x="-40" y="74" width="80" height="38" rx="5" fill="#c8553d" />
              <path d="M-36 70L-66 120-36 110Z" fill="#e6c493" />
              <path d="M36 70L66 120 36 110Z" fill="#e6c493" />
            </g>
          </g>
        </svg>

        {/* ---------- front hill ---------- */}
        <div className="absolute inset-x-0 bottom-0 h-[52%]">
          <svg data-hill2 viewBox="0 0 1600 468" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ filter: "drop-shadow(0 -10px 14px rgba(17,26,48,0.3))" }} aria-hidden="true">
            <path className="h-front" d="M0 190C220 140 440 150 660 184S1040 215 1280 160 1500 140 1600 158V468H0Z" fill="#3f6b57" />
            <path className="h-front2" d="M0 330C260 296 520 322 800 350S1320 358 1600 328V468H0Z" fill="#2f5545" />
          </svg>
        </div>

        {/* ---------- the block ---------- */}
        <svg viewBox={vb} preserveAspectRatio={par} className={cn(art, "z-[11]")} aria-hidden="true">
          <ellipse data-block-shadow cx="808" cy="808" rx="92" ry="13" fill="rgba(17,26,48,0.28)" />
          <g transform="translate(790 752)">
            <g data-block>
              <path d="M-58-58L-30-88H88L58-58Z" fill="#efd3a6" />
              <path d="M58-58L88-88V28L58 58Z" fill="#c4925a" />
              <rect x="-58" y="-58" width="116" height="116" rx="16" fill="#d9ab70" />
              <path d="M-40-30C-10-38 20-22 44-32M-40 0C-8-8 24 8 44-2M-40 28C-12 20 18 34 44 26" fill="none" stroke="#b98448" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
              <circle cx="0" cy="0" r="22" fill="#8aab94" />
            </g>
          </g>
        </svg>

        {/* ---------- captions: a paper page on the same grid as every other section ---------- */}
        {!reduce && (
          <div
            className={cn(
              "pointer-events-none absolute inset-x-0 z-10",
              compact ? "top-0 pt-[calc(var(--safe-top)+0.5rem)]" : "bottom-0 pb-[max(2rem,6svh)]"
            )}
          >
            <div className="page-container">
              <div className="grid w-full max-w-[28rem] sm:max-w-[30rem] split:max-w-[min(30rem,42vw)]">{beats}</div>
            </div>
          </div>
        )}

        {!reduce && (
          <div
            data-scroll-note
            className="pointer-events-none absolute bottom-[38%] right-[12%] z-10 hidden md:block [@media(max-height:560px)]:hidden"
          >
            <HandNote arrow="down-left" className="text-bone" arrowClassName="ml-3">
              keep scrolling, it turns the page
            </HandNote>
          </div>
        )}
      </div>

      {reduce && (
        <div className="bg-ink py-[var(--section-y-sm)]">
          <div className="page-container grid gap-5 sm:grid-cols-2">{beats}</div>
        </div>
      )}
    </section>
  );
}
