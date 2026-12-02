import { CharactersChapter } from "@/components/home/CharactersChapter";
import { CollectionChapter } from "@/components/home/CollectionChapter";
import { FinaleChapter } from "@/components/home/FinaleChapter";
import { HeroChapter } from "@/components/home/HeroChapter";
import { PlayStationsChapter } from "@/components/home/PlayStationsChapter";
import { StoryChapter } from "@/components/home/StoryChapter";
import { WorldChapter } from "@/components/home/WorldChapter";

export default function Home() {
  return (
    <>
      <HeroChapter />
      <StoryChapter />
      <CharactersChapter />
      <CollectionChapter />
      <PlayStationsChapter />
      <WorldChapter />
      <FinaleChapter />
    </>
  );
}
