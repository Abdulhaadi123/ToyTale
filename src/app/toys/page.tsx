import type { Metadata } from "next";
import { Marquee } from "@/components/ui/Marquee";
import { PageHero } from "@/components/ui/PageHero";
import { HeroCluster } from "@/components/ui/HeroCluster";
import { ShelfClient } from "@/components/pages/ShelfClient";
import { HandNote } from "@/components/ui/HandNote";

export const metadata: Metadata = {
  title: "The Shelf — every toy",
  description:
    "Six wooden, tactile, screen-free toys in three chapters: The Littles (0–3), The Builders (3–8) and The Inventors (8+). Take a closer look, or drag any toy into your Toy Box.",
  alternates: { canonical: "/toys" },
};

export default function ToysPage() {
  return (
    <div className="bg-paper">
      <PageHero
        art={<HeroCluster ids={["rainbow-stacker", "sensory-cube", "wooden-rocket"]} />}
        eyebrow="Every toy · six of them · three chapters"
        title="The Shelf"
        intro="Laid out on the floor, the way they'd be if you'd just tipped the box over. Pick one up. Drop it in the box."
      >
        <div className="mt-8 hidden sm:block">
          <HandNote arrow="down-right" arrowClassName="ml-2">
            grab by the photo, drop on the chest
          </HandNote>
        </div>
      </PageHero>
      <ShelfClient />
      <div className="mt-[var(--section-y)] border-y border-ink/10 py-8">
        <Marquee
          items={["Pick one up", "Turn it over", "Make something up", "Do it again"]}
          duration={44}
          className="font-display text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold"
        />
      </div>
      <div className="h-[var(--section-y)]" aria-hidden="true" />
    </div>
  );
}
