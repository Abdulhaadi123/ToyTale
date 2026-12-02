import { DragDropProvider } from "@/components/DragDropProvider";
import { HeroSection } from "@/components/HeroSection";
import { Navbar } from "@/components/Navbar";
import { PlayroomFooter } from "@/components/PlayroomFooter";
import { StoryChapters } from "@/components/StoryChapters";
import { Toy3DModal } from "@/components/Toy3DModal";
import { ToyBoxDock } from "@/components/ToyBoxDock";
import { ToyBoxDrawer } from "@/components/ToyBoxDrawer";

export default function Home() {
  return (
    <DragDropProvider>
      <div className="relative min-h-screen bg-[#FFF9EF]">
        <Navbar />
        <main>
          <HeroSection />
          <StoryChapters />
        </main>
        <PlayroomFooter />
        <ToyBoxDock />
        <ToyBoxDrawer />
        <Toy3DModal />
      </div>
    </DragDropProvider>
  );
}
