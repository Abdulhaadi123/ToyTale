"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { TallyAvatar, type TallyMood, type TallyState } from "./TallyAvatar";

type Toy = { kind: "block" | "ball" | "ring" | "star"; x: string; y: string; s: string; r0: string; r1: string; dx: string; dy: string; t: string; d: string; letter?: string; c1?: string; c2?: string };

/* Toys floating around her, in the shop's colours: along the top, clear of her face and of her speech balloon. */
const TOYS: Toy[] = [
  { kind: "block", letter: "A", x: "2%", y: "6%", s: "2.1rem", r0: "-16deg", r1: "-4deg", dx: "3px", dy: "-9px", t: "8s", d: "0s" },
  { kind: "ring", x: "25%", y: "5%", s: "1.7rem", r0: "-8deg", r1: "16deg", dx: "-3px", dy: "-7px", t: "9s", d: "-4s" },
  { kind: "ball", x: "45%", y: "4%", s: "1.6rem", r0: "0deg", r1: "20deg", dx: "-3px", dy: "-8px", t: "7s", d: "-2s" },
  { kind: "star", x: "36%", y: "15%", s: "1rem", r0: "10deg", r1: "-16deg", dx: "3px", dy: "-7px", t: "7.5s", d: "-5s" },
  { kind: "star", x: "56%", y: "12%", s: "1.1rem", r0: "-12deg", r1: "18deg", dx: "-3px", dy: "-7px", t: "6s", d: "-1s" },
];

const TYPE_MS = 26;
/** her words appear as if typed, in at most 44 steps (about a second) */
function typingStep(length: number) {
  return Math.max(1, Math.ceil(length / 44));
}

/**
 * Her words, typed out. The part not typed yet stays in the line, only invisible, so the balloon has its final size
 * from the first letter and nothing jumps while she types. Screen readers get the whole line at once.
 */
function Typed({ text, play }: { text: string; play: boolean }) {
  const [count, setCount] = useState(play ? 0 : text.length);
  useEffect(() => {
    if (!play) return;
    const step = typingStep(text.length);
    let n = 0;
    const timer = window.setInterval(() => {
      n = Math.min(text.length, n + step);
      setCount(n);
      if (n >= text.length) window.clearInterval(timer);
    }, TYPE_MS);
    return () => window.clearInterval(timer);
  }, [text, play]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, count)}
        {play && count < text.length && <span className="tally-caret" />}
        <span className="invisible">{text.slice(count)}</span>
      </span>
    </>
  );
}

/** The smallest her writing gets (a share of its usual size) when a long line has to fit a small balloon. */
const FIT_MIN = 0.74;

/**
 * Keeps what is said inside the balloon. When a line is longer than the balloon can show (a long answer on a small
 * phone), the writing shrinks a little, only as far as it has to, instead of the balloon scrolling.
 */
function useFit(box: RefObject<HTMLDivElement | null>, said: string) {
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    let live = true;
    const fit = () => {
      if (!live) return;
      let scale = 1;
      el.style.setProperty("--fit", "1");
      while (el.scrollHeight > el.clientHeight && scale > FIT_MIN) {
        scale = Math.max(FIT_MIN, scale - 0.04);
        el.style.setProperty("--fit", scale.toFixed(2));
      }
    };
    fit();
    window.addEventListener("resize", fit);
    // the serif face may arrive after the first measure
    void document.fonts?.ready.then(fit);
    return () => {
      live = false;
      window.removeEventListener("resize", fit);
    };
  }, [box, said]);
}

/**
 * The top of the voice view: Tally in a sunny toy room with a speech balloon. The balloon is the one place she talks:
 * it holds the line she is saying about the toy in front (typed out as she says it), shows "looking for toys" while
 * she thinks, and turns into a dashed "you" balloon with the shopper's own words while they talk.
 */
export function AssistantScene({
  state,
  mood,
  line,
  lineKey,
  typeLine,
  heard,
  tools,
}: {
  state: TallyState;
  mood: TallyMood;
  /** what she says right now */
  line: string;
  /** changes whenever the line is a new one, so it is typed out again */
  lineKey: string;
  /** type the line out (false: show it at once) */
  typeLine: boolean;
  /** the words heard so far while the shopper talks */
  heard: string;
  /** the buttons in the corner */
  tools: ReactNode;
}) {
  const listening = state === "listening";
  const thinking = state === "thinking";
  // what she hears is shown as the last words only, so a long sentence never outgrows the balloon
  const words = heard.length > 92 ? `…${heard.slice(-90).trimStart()}` : heard;
  const balloon = useRef<HTMLDivElement>(null);
  useFit(balloon, listening ? `you:${words}` : thinking ? "thinking" : `tally:${line}`);

  return (
    <div className="tally-scene" data-state={state}>
      <div className="tally-toys" aria-hidden="true">
        {TOYS.map((toy, i) => (
          <i
            key={i}
            className={cn("tally-toy", `tally-toy-${toy.kind}`)}
            data-l={toy.letter}
            style={
              {
                ["--x"]: toy.x,
                ["--y"]: toy.y,
                ["--s"]: toy.s,
                ["--r0"]: toy.r0,
                ["--r1"]: toy.r1,
                ["--dx"]: toy.dx,
                ["--dy"]: toy.dy,
                ["--t"]: toy.t,
                ["--d"]: toy.d,
                ...(toy.c1 ? { ["--c1"]: toy.c1, ["--c2"]: toy.c2 } : null),
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="tally-scene-rings" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="tally-scene-avatar">
        <TallyAvatar state={state} mood={mood} />
      </div>

      <div className="tally-balloon" data-who={listening ? "you" : "tally"} data-mood={mood}>
        <div ref={balloon} className="tally-balloon-in" data-long={!listening && !thinking && line.length > 118 ? "" : undefined} data-lenis-prevent>
          {listening ? (
            <p className="tally-heard" aria-hidden="true">
              {words ? (
                <>
                  {words}
                  <span className="tally-caret" />
                </>
              ) : (
                <>
                  <span className="tally-bars mr-2 align-middle text-clay" aria-hidden="true">
                    {[0.5, 0.9, 0.65, 1, 0.55].map((h, i) => (
                      <i key={i} style={{ ["--i" as string]: i, ["--h" as string]: `${h * 100}%` }} />
                    ))}
                  </span>
                  Go ahead, I&rsquo;m listening
                </>
              )}
            </p>
          ) : thinking ? (
            <p className="tally-says" aria-hidden="true">
              Looking for toys
              <span className="tally-dots ml-2 align-middle">
                <i style={{ ["--i" as string]: 0 }} />
                <i style={{ ["--i" as string]: 1 }} />
                <i style={{ ["--i" as string]: 2 }} />
              </span>
            </p>
          ) : (
            <p className="tally-says" role="status">
              <Typed key={lineKey} text={line} play={typeLine} />
            </p>
          )}
        </div>
      </div>

      {tools}
    </div>
  );
}
