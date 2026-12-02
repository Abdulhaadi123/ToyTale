"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Box, Camera } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ToyProduct } from "@/data/toys";
import { useInView } from "@/hooks/useInView";
import { useFinePointer } from "@/hooks/useMediaQuery";
import { useWebGLSupport } from "@/hooks/useWebGL";
import { Boundary3D } from "@/components/three/Boundary3D";
import { DraggableToy } from "@/components/cart/DraggableToy";

const ToyViewer = dynamic(() => import("@/components/three/ToyViewer"), { ssr: false });

const BACKDROP: Record<string, string> = {
  arch: "50% 50% 7% 7% / 62% 62% 7% 7%",
  squircle: "22%",
  pill: "50% / 30%",
  circle: "50%",
  ticket: "9% 9% 9% 32% / 9% 9% 9% 32%",
  blob: "58% 42% 55% 45% / 48% 56% 44% 52%",
};

/** The toy, as a photograph you can drag — or as a 3D sketch you can pull apart. */
export function ToyHeroStage({ toy }: { toy: ToyProduct }) {
  const [mode, setMode] = useState<"photo" | "sketch">("photo");
  const [amount, setAmount] = useState(0);
  const explode = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, "100px");
  const webgl = useWebGLSupport();
  const fine = useFinePointer();

  return (
    <div className="relative">
      <div ref={stageRef} className="relative mx-auto aspect-square w-full max-w-[40rem]">
        <div
          aria-hidden="true"
          className="absolute inset-[3%] translate-x-3 translate-y-3 opacity-35"
          style={{ borderRadius: BACKDROP[toy.shape], backgroundColor: toy.accentHex }}
        />
        <div
          className="absolute inset-[3%] overflow-hidden"
          style={{ borderRadius: BACKDROP[toy.shape], backgroundColor: toy.tintHex }}
        >
          {mode === "photo" || !webgl ? (
            <DraggableToy toy={toy} label="Drag me" className="absolute inset-0">
              <Image
                src={toy.image}
                alt={`${toy.name}, photographed`}
                fill
                sizes="(min-width: 1024px) 40rem, 90vw"
                priority
                draggable={false}
                className="pointer-events-none object-cover mix-blend-multiply"
              />
            </DraggableToy>
          ) : (
            <div className="absolute inset-0" data-cursor={fine ? "Turn" : undefined}>
              <Boundary3D
                fallback={
                  <div className="grid h-full place-items-center p-8 text-center text-ink-soft">
                    The 3D sketch couldn&rsquo;t start on this device. The photo shows the real toy.
                  </div>
                }
              >
                <ToyViewer
                  active={inView}
                  variant={toy.variant}
                  explode={explode}
                  accent={toy.accentHex}
                  interactive={fine}
                  eventSource={stageRef}
                />
              </Boundary3D>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto mt-6 flex max-w-[40rem] flex-wrap items-center justify-between gap-4">
        {webgl && (
          <div className="flex rounded-full bg-ink/8 p-1" role="group" aria-label="View mode">
            {(
              [
                { id: "photo", label: "Photo", icon: <Camera className="h-4 w-4" /> },
                { id: "sketch", label: "3D sketch", icon: <Box className="h-4 w-4" /> },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                aria-pressed={mode === m.id}
                className={cn(
                  "flex h-10 items-center gap-2 rounded-full px-4 font-display text-sm font-bold transition-colors",
                  mode === m.id ? "bg-ink text-bone" : "text-ink-soft hover:text-ink"
                )}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>
        )}
        {mode === "sketch" && webgl ? (
          <label className="flex flex-1 items-center gap-3 text-sm font-semibold text-ink-soft">
            <span className="whitespace-nowrap">Pull it apart</span>
            <input
              type="range"
              min={0}
              max={100}
              value={amount}
              onChange={(e) => {
                const v = Number(e.target.value);
                setAmount(v);
                explode.current = v / 100;
              }}
              className="h-2 w-full min-w-24 flex-1 cursor-pointer appearance-none rounded-full bg-ink/15 accent-clay"
              aria-label="Pull the 3D sketch apart"
            />
          </label>
        ) : (
          <p className="text-sm text-ink-soft">Drag the photo into the Toy Box.</p>
        )}
      </div>
      {mode === "sketch" && (
        <p className="mx-auto mt-3 max-w-[40rem] text-sm text-ink-soft">
          <span className="font-bold text-ink">Storybook sketch.</span> A 3D drawing of the idea, not the real toy. Drag it round; the photo shows the real thing.
        </p>
      )}
    </div>
  );
}
