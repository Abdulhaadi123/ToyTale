import type { Metadata } from "next";
import { CharactersChapter } from "@/components/home/CharactersChapter";
import { FinaleChapter } from "@/components/home/FinaleChapter";
import { HeroChapter } from "@/components/home/HeroChapter";
import { PlayStationsChapter } from "@/components/home/PlayStationsChapter";
import { ShowroomChapter } from "@/components/home/ShowroomChapter";
import { StoryChapter } from "@/components/home/StoryChapter";
import { WorldChapter } from "@/components/home/WorldChapter";
import { StoryRail } from "@/components/story/StoryRail";

export const metadata: Metadata = {
  title: "The ToyTale story",
  description: "A storybook you can scroll through: meet the characters that live in our toys, then shop the toys behind the story.",
  alternates: { canonical: "/story" },
};

/** The storytelling experience. It lives apart from the shop, but the rail always offers a way back to it. */
export default function StoryPage() {
  return (
    <>
      <StoryRail />
      <HeroChapter />
      <StoryChapter />
      <CharactersChapter />
      <ShowroomChapter />
      <PlayStationsChapter />
      <WorldChapter />
      <FinaleChapter />
    </>
  );
}
