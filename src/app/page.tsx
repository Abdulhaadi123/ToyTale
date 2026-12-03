import { CharactersChapter } from "@/components/home/CharactersChapter";
import { FinaleChapter } from "@/components/home/FinaleChapter";
import { HeroChapter } from "@/components/home/HeroChapter";
import { PlayStationsChapter } from "@/components/home/PlayStationsChapter";
import { ShowroomChapter } from "@/components/home/ShowroomChapter";
import { StoryChapter } from "@/components/home/StoryChapter";
import { WorldChapter } from "@/components/home/WorldChapter";

export default function Home() {
  return (
    <>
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
