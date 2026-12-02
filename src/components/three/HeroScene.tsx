"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { playKnock } from "@/lib/audio";
import { useToyBoxStore } from "@/store/useToyBoxStore";
import { StageCanvas } from "./StageCanvas";
import { getMats, type Mats } from "./materials";
import {
  BallProp,
  CubeToy,
  OrbitToy,
  RainbowToy,
  RocketToy,
  StarProp,
  type Progress,
} from "./toys3d";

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

function restPosition(i: number, compact: boolean): [number, number, number] {
  if (!compact) {
    const gap = i >= 3 ? 0.42 : -0.42;
    return [(i - 3) * 1.4 + gap, 0.58, 0];
  }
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
  compact,
  progress,
  instant,
}: {
  play: boolean;
  compact: boolean;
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

      const [rx, ry] = restPosition(i, compact);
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
  compact,
}: {
  progress: Progress;
  compact: boolean;
}) {
  const { camera, size } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  const smooth = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = progress.current;
    const aspect = size.width / size.height;
    const fov = (camera as THREE.PerspectiveCamera).fov;
    const needW = compact ? 7.4 : 13.6;
    const fitZ = needW / 2 / (Math.tan((fov * Math.PI) / 360) * aspect);
    const baseZ = THREE.MathUtils.clamp(fitZ, 9, 26);
    const ease = p * p * (3 - 2 * p);
    smooth.current.x = THREE.MathUtils.damp(smooth.current.x, state.pointer.x, 3, dt);
    smooth.current.y = THREE.MathUtils.damp(smooth.current.y, state.pointer.y, 3, dt);
    camera.position.set(
      smooth.current.x * 0.9,
      1.9 + smooth.current.y * 0.35 - ease * 0.8,
      baseZ - ease * (baseZ - 3.4)
    );
    // phones: aim lower so the blocks ride high and the copy gets the bottom half
    look.set(smooth.current.x * 0.25, (compact ? -1.5 : 0.7) - ease * 0.3, 0);
    camera.lookAt(look);
  });
  return null;
}

function Floaters({ compact }: { compact: boolean }) {
  const pointerGroup = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    const g = pointerGroup.current;
    if (!g) return;
    g.position.x = THREE.MathUtils.damp(g.position.x, state.pointer.x * -0.6, 2.5, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, state.pointer.y * -0.35, 2.5, dt);
  });

  return (
    <group ref={pointerGroup}>
      <Float speed={1.4} rotationIntensity={0.5} floatIntensity={0.9}>
        <group position={compact ? [-1.9, 3.3, -2] : [-5.3, 2.9, -2.2]} rotation={[0.1, 0.6, 0.12]} scale={compact ? 0.36 : 0.44}>
          <RainbowToy />
        </group>
      </Float>
      <Float speed={1.8} rotationIntensity={0.4} floatIntensity={1}>
        <group position={compact ? [2.1, 3.1, -2] : [5.5, 2.4, -2]} rotation={[0, -0.5, -0.32]} scale={compact ? 0.26 : 0.36}>
          <RocketToy />
        </group>
      </Float>
      {!compact && (
        <Float speed={1.6} rotationIntensity={0.8} floatIntensity={0.8}>
          <group position={[-6.6, 1.9, -3.4]} rotation={[0.15, 0.55, 0.1]} scale={0.34}>
            <CubeToy />
          </group>
        </Float>
      )}
      {!compact && (
        <Float speed={1.5} rotationIntensity={0.6} floatIntensity={0.9}>
          <group position={[1.0, 4.1, -4]} rotation={[0.55, 0.2, 0.1]} scale={0.22}>
            <OrbitToy />
          </group>
        </Float>
      )}
      <Float speed={2.2} rotationIntensity={1.2} floatIntensity={1.3}>
        <group position={compact ? [0, 3.6, -3] : [-2.5, 3.7, -2.6]} scale={compact ? 0.8 : 1}>
          <StarProp color="mustard" />
        </group>
      </Float>
      <Float speed={1.9} rotationIntensity={0.7} floatIntensity={1.2}>
        <group position={compact ? [-2.6, 2.4, -1.6] : [2.7, 3.7, -2.4]}>
          <BallProp color="clay" r={compact ? 0.26 : 0.36} />
        </group>
      </Float>
    </group>
  );
}

export interface HeroSceneProps {
  active: boolean;
  /** the intro loader has finished: let the blocks fall */
  play: boolean;
  progress: Progress;
  eventSource: RefObject<HTMLElement | null>;
  compact: boolean;
  /** reduced motion: skip the tumble-in */
  instant?: boolean;
}

export default function HeroScene({
  active,
  play,
  progress,
  eventSource,
  compact,
  instant = false,
}: HeroSceneProps) {
  return (
    <StageCanvas
      active={active}
      eventSource={eventSource}
      camera={{ position: [0, 1.9, 15], fov: 32 }}
      dpr={[1, compact ? 1.5 : 1.75]}
      contactShadow={{ y: 0.002, scale: 22, opacity: 0.38 }}
    >
      <CameraRig progress={progress} compact={compact} />
      <Letters play={play} compact={compact} progress={progress} instant={instant} />
      <Floaters compact={compact} />
    </StageCanvas>
  );
}
