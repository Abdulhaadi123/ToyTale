import type { Metadata } from "next";
import { CircuitSwitch } from "@/components/experiences/CircuitSwitch";
import { CodeBot } from "@/components/experiences/CodeBot";
import { Countdown } from "@/components/experiences/Countdown";
import { StoryDice } from "@/components/experiences/StoryDice";
import { Xylophone } from "@/components/experiences/Xylophone";
import { WorldStage } from "@/components/pages/WorldStage";
import { PageHero } from "@/components/ui/PageHero";
import { HeroCluster } from "@/components/ui/HeroCluster";
import { Marquee } from "@/components/ui/Marquee";

export const metadata: Metadata = {
  title: "The Play Room — touch everything",
  description:
    "A tiny 3D playroom and five small experiments: a rainbow xylophone, a rocket countdown, a circuit you can break, a robot to teach and story dice.",
  alternates: { canonical: "/world" },
};

const EXPERIMENTS = [
  { id: "xylophone", title: "Bow's rainbow", note: "Ages 0–3", bg: "#f1c1b0", Body: Xylophone, wide: false },
  { id: "countdown", title: "Nova's countdown", note: "Ages 3–8", bg: "#a9cade", Body: Countdown, wide: false },
  { id: "dice", title: "Story dice", note: "Any age. Any story.", bg: "#f5dc9a", Body: StoryDice, wide: true },
  { id: "circuit", title: "Volt's loop", note: "Ages 8+", bg: "#cdd5e4", Body: CircuitSwitch, wide: false },
  { id: "bot", title: "Teach Rollo", note: "Ages 8+", bg: "#e8b29c", Body: CodeBot, wide: false },
] as const;

export default function WorldPage() {
  return (
    <div className="bg-paper pb-32">
      <PageHero
        art={<HeroCluster ids={["wooden-rocket", "coding-bot", "rainbow-stacker"]} />}
        eyebrow="Our world · experiences"
        title="The Play Room"
        intro="A miniature playroom you can look around, and five little experiments you can poke. Nothing here can break."
      />

      <div className="mx-auto max-w-[1500px] px-5 sm:px-10" data-reveal>
        <WorldStage />
      </div>

      <div className="mx-auto mt-32 max-w-[1500px] px-5 sm:px-10">
        <p className="eyebrow text-ink-soft" data-reveal>
          Five experiments
        </p>
        <h2 className="display-xl mt-4 max-w-[14ch]" data-reveal="lines">
          Every toy has a trick.
        </h2>

        <div className="mt-16 grid gap-6 lg:grid-cols-6">
          {EXPERIMENTS.map((e, i) => {
            const Body = e.Body;
            return (
              <section
                key={e.id}
                aria-label={e.title}
                className={`flex min-h-[34rem] flex-col rounded-[2.6rem] p-7 shadow-lift sm:p-9 ${
                  e.wide ? "lg:col-span-6" : i % 3 === 0 ? "lg:col-span-3" : "lg:col-span-3"
                }`}
                style={{ backgroundColor: e.bg }}
                data-reveal
              >
                <header className="flex items-baseline justify-between gap-4">
                  <h3 className="display-md">{e.title}</h3>
                  <span className="eyebrow text-ink/60">{e.note}</span>
                </header>
                <div className="mt-6 min-h-0 flex-1">
                  <Body />
                </div>
              </section>
            );
          })}
        </div>
      </div>

      <div className="mt-32 border-y border-ink/10 py-6">
        <Marquee
          items={["Touch everything", "Nothing breaks", "Try it again", "Make a mess"]}
          duration={44}
          className="font-display text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold"
        />
      </div>
    </div>
  );
}
