import type { Metadata } from "next";
import { GalleryClient } from "@/components/pages/GalleryClient";
import { PageHero } from "@/components/ui/PageHero";
import { HeroCluster } from "@/components/ui/HeroCluster";
import { Marquee } from "@/components/ui/Marquee";

export const metadata: Metadata = {
  title: "The Picture Book — photographs & story mode",
  description:
    "Every ToyTale toy up close: full photographs, close-up details and an Instagram-style tap-through story of all six toys.",
  alternates: { canonical: "/gallery" },
};

export default function GalleryPage() {
  return (
    <div className="bg-paper pb-36">
      <PageHero
        art={<HeroCluster ids={["solar-puzzle", "circuit-lab", "sensory-cube"]} />}
        eyebrow="Gallery · eighteen pictures · one story mode"
        title="The Picture Book"
        intro="Every toy, up close and in focus. Or press the red button and let the story play itself."
      />
      <GalleryClient />
      <div className="mt-32 border-y border-ink/10 py-6">
        <Marquee
          items={["Look closer", "Then closer", "Now turn the page"]}
          duration={40}
          className="font-display text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold"
        />
      </div>
    </div>
  );
}
