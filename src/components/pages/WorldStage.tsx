"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { toyById } from "@/data/toys";
import { useInView } from "@/hooks/useInView";
import { useFinePointer } from "@/hooks/useMediaQuery";
import { useWebGLSupport } from "@/hooks/useWebGL";
import { Boundary3D } from "@/components/three/Boundary3D";
import { TLink, useTransition } from "@/components/shell/Transition";
import { HandNote } from "@/components/ui/HandNote";

const Diorama = dynamic(() => import("@/components/three/Diorama"), { ssr: false });

/** A miniature playroom in 3D. Click any toy to meet it. */
export function WorldStage() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, "150px");
  const webgl = useWebGLSupport();
  const fine = useFinePointer();
  const { go } = useTransition();

  const select = (id: string) => {
    const toy = toyById(id);
    if (toy) go(`/product/${toy.slug}`);
  };

  const fallback = (
    <div className="grid h-full place-items-center p-8 text-center">
      <div>
        <p className="story-voice text-3xl">The playroom needs WebGL.</p>
        <p className="mt-3 text-ink-soft">Everything below still works, and the toys have their own pages.</p>
        <TLink href="/shop" className="mt-5 inline-block rounded-full bg-ink px-6 py-3 font-display font-bold text-bone">
          Browse the shelf
        </TLink>
      </div>
    </div>
  );

  return (
    <div ref={ref} className="relative h-[68svh] min-h-[28rem] w-full overflow-hidden rounded-[2.6rem] bg-[#f7ecd5] shadow-lift ring-1 ring-ink/10" data-cursor={fine ? "Look around" : undefined}>
      {webgl ? (
        <Boundary3D fallback={fallback}>
          <Diorama active={inView} interactive={fine} onSelect={select} eventSource={ref} />
        </Boundary3D>
      ) : (
        fallback
      )}
      <div className="pointer-events-none absolute left-5 top-5 rounded-full bg-bone/90 px-4 py-2 text-sm font-semibold shadow-paper">
        <span className="font-display font-bold">Storybook sketch</span> · tap a toy to meet it
      </div>
      <div className="pointer-events-none absolute bottom-5 right-6 hidden md:block">
        <HandNote arrow="down-left" arrowClassName="ml-4">
          drag to look around
        </HandNote>
      </div>
      <div className="pointer-events-none absolute bottom-5 left-5 flex -space-x-2">
        {["rainbow-stacker", "wooden-rocket", "coding-bot"].map((id) => {
          const t = toyById(id);
          return t ? (
            <span key={id} className="relative h-10 w-10 overflow-hidden rounded-full ring-2 ring-bone" style={{ backgroundColor: t.tintHex }}>
              <Image src={t.image} alt="" fill sizes="40px" className="object-cover mix-blend-multiply" />
            </span>
          ) : null;
        })}
      </div>
    </div>
  );
}
