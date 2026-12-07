"use client";

import { useState } from "react";
import Image from "next/image";
import confetti from "canvas-confetti";
import { SHAPE_CLASS } from "@/lib/shapes";
import { cn } from "@/lib/cn";
import { TOY_CATALOG, toyById } from "@/data/toys";
import { productOf } from "@/data/catalog";
import { AddButton } from "@/components/cart/AddButton";
import { TLink } from "@/components/shell/Transition";

type Scores = Record<string, number>;
interface Option {
  label: string;
  points: Scores;
}

const QUESTIONS: { q: string; options: Option[] }[] = [
  {
    q: "It's a rainy Saturday. What happens?",
    options: [
      { label: "A fort, a blanket, and not leaving it", points: { "rainbow-stacker": 2, "solar-puzzle": 1 } },
      { label: "Every button in the house gets pressed", points: { "sensory-cube": 2, "circuit-lab": 1 } },
      { label: "Things get launched off the sofa", points: { "wooden-rocket": 2, "circuit-lab": 1 } },
      { label: "A plan. Then a better plan.", points: { "coding-bot": 2, "solar-puzzle": 1 } },
    ],
  },
  {
    q: "Pick a superpower.",
    options: [
      { label: "Infinite patience", points: { "rainbow-stacker": 2, "solar-puzzle": 1 } },
      { label: "Making things light up", points: { "circuit-lab": 2, "sensory-cube": 1 } },
      { label: "Flying (with a countdown)", points: { "wooden-rocket": 2, "coding-bot": 1 } },
      { label: "Always knowing the next step", points: { "coding-bot": 2, "solar-puzzle": 1 } },
    ],
  },
  {
    q: "Snack time looks like…",
    options: [
      { label: "Quiet, with a good view", points: { "solar-puzzle": 2, "rainbow-stacker": 1 } },
      { label: "Chaos, but the fun kind", points: { "sensory-cube": 2, "wooden-rocket": 1 } },
      { label: "A dramatic announcement first", points: { "circuit-lab": 2, "wooden-rocket": 1 } },
      { label: "Exactly the same as yesterday", points: { "coding-bot": 2, "rainbow-stacker": 1 } },
    ],
  },
];

/** Which ToyTale character is your child? (Or you.) Gloriously unscientific. */
export function CharacterQuiz() {
  const [step, setStep] = useState(0);
  const [scores, setScores] = useState<Scores>({});
  const done = step >= QUESTIONS.length;

  const winnerId = done
    ? TOY_CATALOG.map((t) => t.id).sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0))[0]
    : null;
  const winner = winnerId ? toyById(winnerId) : null;

  const choose = (opt: Option) => {
    const next = { ...scores };
    Object.entries(opt.points).forEach(([id, n]) => (next[id] = (next[id] ?? 0) + n));
    setScores(next);
    const nextStep = step + 1;
    setStep(nextStep);
    if (nextStep >= QUESTIONS.length) {
      confetti({
        particleCount: 80,
        spread: 80,
        origin: { y: 0.7 },
        colors: ["#c8553d", "#e3a53b", "#8aab94", "#5a8cb3", "#f1c1b0"],
        disableForReducedMotion: true,
        zIndex: 130,
      });
    }
  };

  return (
    <div
      className="mx-auto max-w-4xl overflow-hidden rounded-[2.8rem] p-7 shadow-lift transition-colors duration-700 sm:p-12"
      style={{ backgroundColor: winner ? winner.tintHex : "#fbf7ee" }}
    >
      {!done ? (
        <div key={step} className="fade-up">
          <div className="flex items-center justify-between">
            <p className="eyebrow text-ink-soft">
              Question {step + 1} of {QUESTIONS.length}
            </p>
            <div className="flex gap-1.5" aria-hidden="true">
              {QUESTIONS.map((_, i) => (
                <span key={i} className={cn("h-2 w-8 rounded-full", i <= step ? "bg-clay" : "bg-ink/15")} />
              ))}
            </div>
          </div>
          <h3 className="display-lg mt-6" style={{ fontSize: "clamp(2rem, 4.6vw, 3.8rem)" }}>
            {QUESTIONS[step].q}
          </h3>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {QUESTIONS[step].options.map((o) => (
              <button
                key={o.label}
                type="button"
                onClick={() => choose(o)}
                className="rounded-3xl bg-paper px-6 py-5 text-left font-display text-lg font-bold leading-snug shadow-[0_5px_0_0_#d8c9a6] transition-all duration-200 hover:-translate-y-0.5 hover:bg-mustard active:translate-y-1 active:shadow-none"
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        winner && (
          <div className="fade-up grid items-center gap-8 md:grid-cols-[0.9fr_1.1fr]">
            <div
              className={cn("relative mx-auto aspect-square w-full max-w-[18rem] overflow-hidden border-[6px] border-bone shadow-lift", SHAPE_CLASS[winner.shape])}
              style={{ backgroundColor: winner.tintHex }}
            >
              <Image src={winner.image} alt={`${winner.name}, photographed`} fill sizes="300px" className="object-cover mix-blend-multiply" />
            </div>
            <div>
              <p className="eyebrow text-ink/85">You&rsquo;re most like…</p>
              <h3 className="display-xl" style={{ fontSize: "clamp(3.6rem, 9vw, 7rem)" }}>
                {winner.character.name}
              </h3>
              <p className="story-voice mt-1 text-[1.7rem] leading-tight">{winner.character.role}</p>
              <p className="mt-4 max-w-md text-ink/80">{winner.character.intro}</p>
              <p className="mt-4 rounded-2xl bg-bone/80 px-5 py-3 font-display text-lg font-bold">
                “{winner.character.catchphrase}”
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <AddButton product={productOf(winner)} variant="pill" />
                <TLink
                  href={`/product/${winner.slug}`}
                  className="rounded-full px-5 py-3 font-display font-bold ring-2 ring-ink/25 transition-colors hover:bg-ink hover:text-bone"
                >
                  Meet {winner.character.name}
                </TLink>
                <button
                  type="button"
                  onClick={() => {
                    setStep(0);
                    setScores({});
                  }}
                  className="px-3 py-3 font-display font-bold underline underline-offset-4"
                >
                  Take it again
                </button>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
