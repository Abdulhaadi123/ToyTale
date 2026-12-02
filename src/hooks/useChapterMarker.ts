"use client";

import { useEffect, type RefObject } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { useUIStore } from "@/store/useUIStore";

/** Tells the header which story chapter is currently centred in the viewport. */
export function useChapterMarker(
  ref: RefObject<HTMLElement | null>,
  index: number,
  total: number,
  label: string
): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top 55%",
      end: "bottom 55%",
      onToggle: (self) => {
        if (self.isActive) {
          useUIStore.getState().setChapter({ index, total, label });
        }
      },
    });
    return () => {
      trigger.kill();
      // leaving the story: don't leave a stale chapter label in the header
      if (useUIStore.getState().chapter?.index === index) {
        useUIStore.getState().setChapter(null);
      }
    };
  }, [ref, index, total, label]);
}
