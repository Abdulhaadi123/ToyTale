"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Float, Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { playKnock } from "@/lib/audio";
import { useToyBoxStore } from "@/store/useToyBoxStore";
import { HandNote } from "@/components/ui/HandNote";
import { StageCanvas } from "./StageCanvas";
import { getMats, type Mats } from "./materials";
import { RainbowToy, RocketToy, StarProp, type Progress } from "./toys3d";

const WORD = ["T", "o", "y", "T", "a", "l", "e"] as const;
type BlockColor = keyof Pick<Mats, "clay" | "mustard" | "sage" | "skyDeep" | "blush">;
const BLOCKS: { mat: BlockColor; glyph: string }[] = [
  { mat: "clay", glyph: "#fbf7ee" },
  { mat: "mustard", glyph: "#1b2742" },
  { mat: "sage", glyph: "#fbf7ee" },
  { mat: "skyDeep", glyph: "#fbf7ee" },
  { mat: "blush", glyph: "#1b2742" },
  { mat: "clay", glyph: "#fbf7ee" },
  { mat: "mustard", glyph: "#1b2742" },
];

/** tumble directions while falling in (deterministic so renders are stable) */
const SPIN = [0.9, -1.3, 0.7, -0.9, 1.2, -0.7, 1.0];
const TILT = [0.5, -0.4, 0.6, -0.5, 0.35, -0.6, 0.45];

/** "Toy" sits on top of "Tale": a calm, compact stack that fits a column as well as a phone. */
function restPosition(i: number): [number, number, number] {
  if (i < 3) return [(i - 1) * 1.32, 1.98, 0];
  return [(i - 3 - 1.5) * 1.32, 0.58, 0];
}

/** Paints a letter into a canvas texture (module-level so three.js objects are mutated outside React render scope). */
function drawGlyph(texture: THREE.CanvasTexture, letter: string, color: string) {
  const canvas = texture.image as HTMLCanvasElement;
  const g = canvas.getContext("2d");
  if (!g) return;
  const family =
    getComputedStyle(document.documentElement).getPropertyValue("--ff-display").trim() ||
    "system-ui, sans-serif";
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = color;
  g.font = `800 210px ${family}`;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  const m = g.measureText(letter);
  const ascent = m.actualBoundingBoxAscent || 150;
  const descent = m.actualBoundingBoxDescent || 0;
  g.fillText(letter, 128, 128 + (ascent - descent) / 2);
  texture.needsUpdate = true;
}

function createGlyphTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function useGlyphTexture(letter: string, color: string) {
  const texture = useMemo(() => createGlyphTexture(), []);
  useEffect(() => {
    drawGlyph(texture, letter, color);
    // the display font may still be loading when the canvas mounts
    document.fonts?.ready.then(() => drawGlyph(texture, letter, color)).catch(() => {});
  }, [texture, letter, color]);
  return texture;
}

interface BlockProps {
  index: number;
  groupRef: (el: THREE.Group | null) => void;
  onPoke: (index: number) => void;
}

function LetterBlock({ index, groupRef, onPoke }: BlockProps) {
  const mats = getMats();
  const spec = BLOCKS[index];
  const glyph = useGlyphTexture(WORD[index], spec.glyph);
  return (
    <group
      ref={groupRef}
      visible={false}
      onPointerDown={(e) => {
        e.stopPropagation();
        onPoke(index);
      }}
    >
      <RoundedBox args={[1.2, 1.2, 1.2]} radius={0.16} smoothness={6} castShadow receiveShadow>
        <primitive object={mats[spec.mat]} attach="material" />
      </RoundedBox>
      {[0.612, -0.612].map((z) => (
        <mesh key={z} position={[0, 0, z]} rotation={[0, z < 0 ? Math.PI : 0, 0]}>
          <planeGeometry args={[0.96, 0.96]} />
          <meshStandardMaterial map={glyph} transparent roughness={0.65} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
    </group>
  );
}

interface SimBlock {
  settled: boolean;
  y: number;
  vy: number;
  x: number;
  vx: number;
  rx: number;
  vrx: number;
  rz: number;
  vrz: number;
  lastHit: number;
}

function Letters({
  play,
  progress,
  instant,
}: {
  play: boolean;
  progress: Progress;
  instant: boolean;
}) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const sim = useRef<SimBlock[]>(
    WORD.map((_, i) => ({
      settled: false,
      y: 11 + i * 1.3,
      vy: 0,
      x: 0,
      vx: 0,
      rx: TILT[i] * 3,
      vrx: 0,
      rz: SPIN[i] * 2,
      vrz: 0,
      lastHit: -10,
    }))
  );
  const playStart = useRef<number | null>(null);
  const clock = useRef(0);
  const { viewport } = useThree();

  const poke = (i: number, strength = 1) => {
    const s = sim.current[i];
    s.vy = 5.2 * strength;
    s.vx = (i - 3) * 0.25;
    s.vrz += (i % 2 ? -1 : 1) * 3 * strength;
    s.vrx += 1.5 * strength;
    playKnock(useToyBoxStore.getState().soundEnabled, 0.75 + i * 0.09);
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    clock.current = t;
    if (play && playStart.current === null) playStart.current = t;
    const p = progress.current;
    const px = (state.pointer.x * viewport.width) / 2;
    const py = (state.pointer.y * viewport.height) / 2;

    sim.current.forEach((s, i) => {
      const g = refs.current[i];
      if (!g) return;
      // keep blocks parked out of sight until the intro loader has finished
      if (!play || playStart.current === null) {
        g.visible = false;
        return;
      }
      const started = t - playStart.current > 0.15 + i * 0.12;
      g.visible = started;
      if (!started) return;

      const [rx, ry] = restPosition(i);
      if (instant && !s.settled) {
        // reduced motion: no tumble, blocks simply sit where they belong
        s.settled = true;
        s.y = ry;
        s.vy = 0;
        s.rx = 0;
        s.rz = 0;
      }
      // spring toward the rest height (bouncy, like a wooden block settling)
      const k = 80;
      const c = 8;
      s.vy += ((ry - s.y) * k - s.vy * c) * dt;
      s.y += s.vy * dt;
      s.vx += ((0 - s.x) * 50 - s.vx * 7) * dt;
      s.x += s.vx * dt;
      s.vrx += ((0 - s.rx) * 46 - s.vrx * 6.5) * dt;
      s.rx += s.vrx * dt;
      s.vrz += ((0 - s.rz) * 46 - s.vrz * 6.5) * dt;
      s.rz += s.vrz * dt;

      // pointer brushes past → block hops
      const wx = rx + s.x;
      if (
        s.y < ry + 0.4 &&
        t - s.lastHit > 0.65 &&
        Math.hypot(px - wx, py - s.y) < 0.82 &&
        state.pointer.x !== 0
      ) {
        s.lastHit = t;
        poke(i, 0.8);
      }

      // scroll: the blocks spread apart as the camera flies through the word
      const spread = 1 + p * 1.15;
      g.position.set(wx * spread, s.y - p * p * 3.4, p * (i - 3) * -0.6);
      g.rotation.set(s.rx + p * (TILT[i] * 1.6), p * (i - 3) * 0.5, s.rz * 0.35 + p * SPIN[i] * 0.7);
    });
  });

  return (
    <>
      {WORD.map((_, i) => (
        <LetterBlock
          key={i}
          index={i}
          groupRef={(el) => {
            refs.current[i] = el;
          }}
          onPoke={(idx) => {
            sim.current[idx].lastHit = clock.current;
            poke(idx, 1.15);
          }}
        />
      ))}
    </>
  );
}

function CameraRig({
  progress,
  layout,
}: {
  progress: Progress;
  layout: HeroLayout;
}) {
  const { camera, size } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  const smooth = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = progress.current;
    const aspect = size.width / size.height;
    const fov = (camera as THREE.PerspectiveCamera).fov;
    const half = Math.tan((fov * Math.PI) / 360);
    const split = layout === "split";

    // The stack of blocks (and the toys floating over it) must fit the part of the canvas it
    // lives in: the right half beside the copy on wide screens, the whole width on phones.
    const share = split ? 0.5 : 1;
    const fitW = (split ? 8.6 : 7.6) / share / 2 / (half * aspect);
    const fitH = (split ? 7.4 : 7.6) / 2 / half;
    const baseZ = THREE.MathUtils.clamp(Math.max(fitW, fitH), 9, 38);
    const visibleH = 2 * half * baseZ;
    // push the whole scene into the right-hand column, then let it drift back to the middle as the camera flies through
    const shiftX = split ? -0.215 * (visibleH * aspect) : 0;

    const ease = p * p * (3 - 2 * p);
    smooth.current.x = THREE.MathUtils.damp(smooth.current.x, state.pointer.x, 3, dt);
    smooth.current.y = THREE.MathUtils.damp(smooth.current.y, state.pointer.y, 3, dt);
    // Where the middle of the scene should sit on screen (0 = top, 1 = bottom). Wide screens centre the
    // blocks in their column; stacked screens centre them in the free band between the header and the
    // copy, but never closer to the header than their own height allows.
    const header = 84 / size.height;
    const halfScene = 2.45 / visibleH;
    const centre = split
      ? 0.43
      : Math.max(header + halfScene + 0.02, Math.min(1 - halfScene - 0.03, (header + 0.97) / 2));
    const lookY = 2.2 + (centre - 0.5) * visibleH;
    camera.position.set(
      smooth.current.x * 0.9 + shiftX * (1 - ease),
      lookY + (split ? 0.9 : 1.4) + smooth.current.y * 0.35 - ease * 0.8,
      baseZ - ease * (baseZ - 3.4)
    );
    look.set(smooth.current.x * 0.25 + shiftX * (1 - ease), lookY - ease * 0.3, 0);
    camera.lookAt(look);
  });
  return null;
}

/** A scribbled nudge pinned to the blocks themselves, so it can never drift away from them. */
function PokeNote({ progress, host }: { progress: Progress; host: RefObject<HTMLElement | null> }) {
  const el = useRef<HTMLDivElement>(null);
  useFrame(() => {
    if (el.current) el.current.style.opacity = String(Math.max(0, 1 - progress.current * 5));
  });
  return (
    <Html portal={host as RefObject<HTMLElement>} position={[3.35, 3.1, 0]} center zIndexRange={[8, 0]} style={{ pointerEvents: "none" }}>
      <div ref={el} className="whitespace-nowrap">
        <HandNote arrow="down-left" className="text-clay-deep" arrowClassName="ml-2">
          poke the blocks!
        </HandNote>
      </div>
    </Html>
  );
}

function Floaters({ layout, progress, host }: { layout: HeroLayout; progress: Progress; host: RefObject<HTMLElement | null> }) {
  const pointerGroup = useRef<THREE.Group>(null);
  const roomForNote = useThree((st) => st.size.width >= 900 && st.size.height >= 560);
  const split = layout === "split";
  useFrame((state, dt) => {
    const g = pointerGroup.current;
    if (!g) return;
    g.position.x = THREE.MathUtils.damp(g.position.x, state.pointer.x * -0.6, 2.5, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, state.pointer.y * -0.35, 2.5, dt);
  });

  return (
    <group ref={pointerGroup}>
      <Float speed={1.4} rotationIntensity={0.5} floatIntensity={0.9}>
        <group position={split ? [-3.2, 3.5, -2] : [-2.2, 3.3, -2]} rotation={[0.1, 0.6, 0.12]} scale={split ? 0.42 : 0.34}>
          <RainbowToy />
        </group>
      </Float>
      <Float speed={2.2} rotationIntensity={1.2} floatIntensity={1.3}>
        <group position={split ? [0.9, 4.1, -3] : [0.4, 3.7, -3]} scale={split ? 0.85 : 0.7}>
          <StarProp color="mustard" />
        </group>
      </Float>
      <Float speed={1.8} rotationIntensity={0.3} floatIntensity={0.6}>
        <group position={split ? [3.9, 1.2, -1.2] : [2.8, 3.5, -2]} rotation={[0, -0.45, -0.1]} scale={split ? 0.4 : 0.26}>
          <RocketToy />
        </group>
      </Float>
      {split && roomForNote && <PokeNote progress={progress} host={host} />}
    </group>
  );
}

export type HeroLayout = "split" | "stack";

export interface HeroSceneProps {
  active: boolean;
  /** the intro loader has finished: let the blocks fall */
  play: boolean;
  progress: Progress;
  eventSource: RefObject<HTMLElement | null>;
  /** where pinned labels are mounted: the pinned (sticky) stage the canvas fills */
  host?: RefObject<HTMLElement | null>;
  /** "split": the scene fills a column beside the copy; "stack": phones and portrait screens */
  layout: HeroLayout;
  /** reduced motion: skip the tumble-in */
  instant?: boolean;
}

export default function HeroScene({
  active,
  play,
  progress,
  eventSource,
  host,
  layout,
  instant = false,
}: HeroSceneProps) {
  return (
    <StageCanvas
      active={active}
      eventSource={eventSource}
      camera={{ position: [0, 1.9, 15], fov: 32 }}
      dpr={[1, layout === "stack" ? 1.5 : 1.75]}
      contactShadow={{ y: 0.002, scale: 16, opacity: 0.38 }}
    >
      <CameraRig progress={progress} layout={layout} />
      <Letters play={play} progress={progress} instant={instant} />
      <Floaters layout={layout} progress={progress} host={host ?? eventSource} />
    </StageCanvas>
  );
}
